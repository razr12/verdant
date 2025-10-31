const fs = require('fs');
const path = require('path');
const solc = require('solc');

class ContractCompiler {
  constructor() {
    this.contractsDir = path.join(__dirname, '..', 'src');
    this.buildDir = path.join(__dirname, '..', 'build');
    
    if (!fs.existsSync(this.buildDir)) {
      fs.mkdirSync(this.buildDir, { recursive: true });
    }
  }

  
  readContracts() {
    const contracts = {};
    
    const readDirectory = (dir, basePath = '') => {
      const files = fs.readdirSync(dir);
      
      files.forEach(file => {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        
        if (stat.isDirectory()) {
          readDirectory(filePath, path.join(basePath, file));
        } else if (file.endsWith('.sol')) {
          const contractPath = path.join(basePath, file);
          const content = fs.readFileSync(filePath, 'utf8');
          contracts[contractPath] = { content };
        }
      });
    };
    
    readDirectory(this.contractsDir);
    return contracts;
  }

  
  compile() {
    console.log('🔨 Starting contract compilation...');
    
    const contracts = this.readContracts();
    
    if (Object.keys(contracts).length === 0) {
      console.log('❌ No Solidity files found in contracts/src');
      return;
    }
    
    console.log(`📁 Found ${Object.keys(contracts).length} contract files:`);
    Object.keys(contracts).forEach(file => {
      console.log(`   - ${file}`);
    });
    
    
    const input = {
      language: 'Solidity',
      sources: contracts,
      settings: {
        outputSelection: {
          '*': {
            '*': ['abi', 'evm.bytecode', 'evm.deployedBytecode']
          }
        },
        optimizer: {
          enabled: true,
          runs: 200
        }
      }
    };
    
    try {
      console.log('⚙️ Compiling contracts...');
      const output = JSON.parse(solc.compile(JSON.stringify(input)));
      
      if (output.errors) {
        const errors = output.errors.filter(error => error.severity === 'error');
        const warnings = output.errors.filter(error => error.severity === 'warning');
        
        if (warnings.length > 0) {
          console.log('⚠️ Compilation warnings:');
          warnings.forEach(warning => {
            console.log(`   ${warning.formattedMessage}`);
          });
        }
        
        if (errors.length > 0) {
          console.log('❌ Compilation errors:');
          errors.forEach(error => {
            console.log(`   ${error.formattedMessage}`);
          });
          return;
        }
      }
      
      
      let compiledCount = 0;
      
      for (const contractFile in output.contracts) {
        for (const contractName in output.contracts[contractFile]) {
          const contract = output.contracts[contractFile][contractName];
          
          
          const abiPath = path.join(this.buildDir, `${contractName}.abi`);
          fs.writeFileSync(abiPath, JSON.stringify(contract.abi, null, 2));
          
          
          const bytecodePath = path.join(this.buildDir, `${contractName}.bin`);
          fs.writeFileSync(bytecodePath, contract.evm.bytecode.object);
          
          
          const deployedBytecodePath = path.join(this.buildDir, `${contractName}-deployed.bin`);
          fs.writeFileSync(deployedBytecodePath, contract.evm.deployedBytecode.object);
          
          
          const contractInfoPath = path.join(this.buildDir, `${contractName}.json`);
          fs.writeFileSync(contractInfoPath, JSON.stringify({
            contractName,
            sourceFile: contractFile,
            abi: contract.abi,
            bytecode: contract.evm.bytecode.object,
            deployedBytecode: contract.evm.deployedBytecode.object,
            compiledAt: new Date().toISOString()
          }, null, 2));
          
          console.log(`✅ Compiled ${contractName} from ${contractFile}`);
          compiledCount++;
        }
      }
      
      console.log(`🎉 Successfully compiled ${compiledCount} contracts!`);
      console.log(`📁 Build artifacts saved to: ${this.buildDir}`);
      
      
      const indexPath = path.join(this.buildDir, 'index.json');
      const buildFiles = fs.readdirSync(this.buildDir);
      const contractsInfo = {};
      
      buildFiles.forEach(file => {
        if (file.endsWith('.json') && file !== 'index.json') {
          const contractName = file.replace('.json', '');
          const contractInfo = JSON.parse(fs.readFileSync(path.join(this.buildDir, file), 'utf8'));
          contractsInfo[contractName] = contractInfo;
        }
      });
      
      fs.writeFileSync(indexPath, JSON.stringify({
        compiledAt: new Date().toISOString(),
        contracts: contractsInfo
      }, null, 2));
      
      console.log('📋 Created build index file');
      
    } catch (error) {
      console.error('❌ Compilation failed:', error);
    }
  }
}

if (require.main === module) {
  const compiler = new ContractCompiler();
  compiler.compile();
}

module.exports = { ContractCompiler };

