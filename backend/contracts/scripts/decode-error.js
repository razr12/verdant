const { ethers } = require("ethers");

async function decodeError(errorData) {
    try {
        console.log('🔍 Decoding error data:', errorData);
        
        if (errorData.startsWith('0x08c379a')) {
            const reason = ethers.utils.defaultAbiCoder.decode(
                ['string'],
                ethers.utils.hexDataSlice(errorData, 4)
            );
            console.log('✅ Decoded error message:', reason[0]);
            return reason[0];
        } else {
            console.log('❌ Error data does not start with Error(string) selector');
            console.log('Raw error data:', errorData);
            return null;
        }
    } catch (error) {
        console.error('❌ Failed to decode error:', error.message);
        return null;
    }
}

async function main() {
    
    const args = process.argv.slice(2);
    if (args.length === 0) {
        console.log('Usage: node decode-error.js <error_data>');
        console.log('Example: node decode-error.js 0x08c379a00000000000000000000000000000000000000000000000000000000000000020000000000000000000000000000000000000000000000000000000000000001b52656d697420746f6b656e20616c726561647920637265617465640000000000');
        return;
    }
    
    const errorData = args[0];
    await decodeError(errorData);
}

if (require.main === module) {
    main().catch(console.error);
}

module.exports = { decodeError };

