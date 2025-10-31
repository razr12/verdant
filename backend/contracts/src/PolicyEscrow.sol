pragma solidity ^0.8.0;

/**
 * @title PolicyEscrow
 * @dev Escrow contract for insurance policy deposits and payouts
 * 
 * Flow:
 * 1. Insurer deposits coverage amount for policy
 * 2. Farmers pay premiums to purchase policies
 * 3. In case of claim: farmers get payouts from coverage pool
 * 4. If no claims: insurer can withdraw deposit + collect premiums
 */
contract PolicyEscrow {
    
    event PolicyCreated(string indexed policyId, address indexed insurer, uint256 coverageAmount, uint256 premiumAmount, uint256 maxQuantity);
    event CoverageDeposited(string indexed policyId, address indexed insurer, uint256 amount);
    event PremiumPaid(string indexed policyId, address indexed farmer, uint256 amount);
    event ClaimPaid(string indexed policyId, address indexed farmer, uint256 amount);
    event DepositWithdrawn(string indexed policyId, address indexed insurer, uint256 amount);
    event PremiumsCollected(string indexed policyId, address indexed insurer, uint256 amount);
    event TriggerMarked(string indexed policyId, address indexed oracle);
    
    enum PolicyState {
        Draft,      // Policy created but not funded
        Funded,     // Coverage deposited, ready for sales
        Active,     // Policies sold, coverage period active
        Expired,    // Coverage period ended
        Claimed     // Claims processed
    }
    
    struct Policy {
        string policyId;
        address insurer;
        uint256 coverageAmount;     // Coverage per policy
        uint256 premiumAmount;      // Premium per policy
        uint256 maxQuantity;        // Max policies to sell
        uint256 soldQuantity;       // Policies sold
        uint256 totalDeposit;       // Total coverage deposited
        uint256 totalPremiums;      // Total premiums collected
        uint256 totalClaims;        // Total claims paid
        uint256 startDate;
        uint256 endDate;
        PolicyState state;
        bool claimsEnabled;         // Can process claims
        mapping(address => bool) hasPurchased;  // Track farmer purchases
        mapping(address => bool) hasClaimed;    // Track farmer claims
        bool isSettled;                         // whether payout was settled
        address[] purchasers;                   // list of farmer addresses who purchased
    }
    
    mapping(string => Policy) public policies;
    mapping(string => bool) public policyExists;
    string[] public policyIds;
    
    address public owner;
    mapping(address => bool) public authorizedOracles; // For claim processing
    
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }
    
    modifier onlyInsurer(string memory policyId) {
        require(policies[policyId].insurer == msg.sender, "Only policy insurer");
        _;
    }
    
    modifier onlyAuthorizedOracle() {
        require(authorizedOracles[msg.sender], "Only authorized oracle");
        _;
    }
    
    modifier policyInState(string memory policyId, PolicyState expectedState) {
        require(policies[policyId].state == expectedState, "Invalid policy state");
        _;
    }
    
    constructor() {
        owner = msg.sender;
        authorizedOracles[owner] = true;
    }
    
    /**
     * @dev Create a new insurance policy (called by backend after NFT collection creation)
     */
    function createPolicy(
        string memory policyId,
        address insurerAddress,
        uint256 coverageAmount,
        uint256 premiumAmount,
        uint256 maxQuantity,
        uint256 startDate,
        uint256 endDate
    ) external {
        require(!policyExists[policyId], "Policy already exists");
        require(coverageAmount > 0, "Coverage amount must be > 0");
        require(premiumAmount > 0, "Premium amount must be > 0");
        require(maxQuantity > 0, "Max quantity must be > 0");
        require(endDate > startDate, "End date must be after start date");
        
        Policy storage policy = policies[policyId];
        policy.policyId = policyId;
        policy.insurer = insurerAddress;
        policy.coverageAmount = coverageAmount;
        policy.premiumAmount = premiumAmount;
        policy.maxQuantity = maxQuantity;
        policy.totalDeposit = coverageAmount * maxQuantity;
        policy.startDate = startDate;
        policy.endDate = endDate;
        policy.state = PolicyState.Draft;
        policy.claimsEnabled = false;
        policy.isSettled = false;
        
        policyExists[policyId] = true;
        policyIds.push(policyId);
        
        emit PolicyCreated(policyId, msg.sender, coverageAmount, premiumAmount, maxQuantity);
    }
    
    /**
     * @dev Insurer deposits coverage amount for the policy
     */
    function depositCoverage(string memory policyId) 
        external 
        payable 
        onlyInsurer(policyId)
        policyInState(policyId, PolicyState.Draft)
    {
        Policy storage policy = policies[policyId];
        uint256 requiredDeposit = policy.totalDeposit;
        
        require(msg.value == requiredDeposit, "Incorrect deposit amount");
        
        policy.state = PolicyState.Funded;
        
        emit CoverageDeposited(policyId, msg.sender, msg.value);
    }
    
    /**
     * @dev Farmer pays premium to purchase policy
     */
    function payPremium(string memory policyId) 
        external 
        payable 
        policyInState(policyId, PolicyState.Funded)
    {
        Policy storage policy = policies[policyId];
        
        require(msg.value == policy.premiumAmount, "Incorrect premium amount");
        require(policy.soldQuantity < policy.maxQuantity, "Policy sold out");
        require(!policy.hasPurchased[msg.sender], "Already purchased");
        require(block.timestamp >= policy.startDate, "Policy not yet active");
        require(block.timestamp <= policy.endDate, "Policy expired");
        
        policy.hasPurchased[msg.sender] = true;
        policy.soldQuantity++;
        policy.totalPremiums += msg.value;
        withdrawablePremiums[policy.insurer] += msg.value;
        emit PremiumsCollected(policyId, policy.insurer, msg.value);
        policy.purchasers.push(msg.sender);
        
        if (policy.soldQuantity == policy.maxQuantity) {
            policy.state = PolicyState.Active;
            policy.claimsEnabled = true;
        }
        
        emit PremiumPaid(policyId, msg.sender, msg.value);
    }
    
    /**
     * @dev Process claim payout (called by authorized oracle)
     */
    function processClaim(string memory policyId, address farmer, uint256 claimAmount) 
        external 
        onlyAuthorizedOracle
    {
        Policy storage policy = policies[policyId];
        
        require(policy.claimsEnabled, "Claims not enabled");
        require(policy.hasPurchased[farmer], "Farmer has no policy");
        require(!policy.hasClaimed[farmer], "Already claimed");
        require(claimAmount <= policy.coverageAmount, "Claim exceeds coverage");
        require(address(this).balance >= claimAmount, "Insufficient contract balance");
        
        policy.hasClaimed[farmer] = true;
        policy.totalClaims += claimAmount;
        
        payable(farmer).transfer(claimAmount);
        
        emit ClaimPaid(policyId, farmer, claimAmount);
    }

    /**
     * @dev Trigger parametric payout to all purchasers who haven't claimed yet (called by authorized oracle)
     */
    function triggerPayout(string memory policyId) external onlyAuthorizedOracle {
        Policy storage policy = policies[policyId];
        require(policyExists[policyId], "Policy does not exist");
        require(!policy.isSettled, "Policy already settled");
        require(
            policy.state == PolicyState.Active || policy.claimsEnabled,
            "Policy not active for claims"
        );

        uint256 remainingPurchasers = 0;
        for (uint256 i = 0; i < policy.purchasers.length; i++) {
            address purchaser = policy.purchasers[i];
            if (policy.hasPurchased[purchaser] && !policy.hasClaimed[purchaser]) {
                remainingPurchasers++;
            }
        }
        require(remainingPurchasers > 0, "No eligible purchasers");

        uint256 totalRequired = remainingPurchasers * policy.coverageAmount;
        require(address(this).balance >= totalRequired, "Insufficient contract balance");

        for (uint256 i = 0; i < policy.purchasers.length; i++) {
            address purchaser = policy.purchasers[i];
            if (policy.hasPurchased[purchaser] && !policy.hasClaimed[purchaser]) {
                policy.hasClaimed[purchaser] = true;
                policy.totalClaims += policy.coverageAmount;
                payable(purchaser).transfer(policy.coverageAmount);
                emit ClaimPaid(policyId, purchaser, policy.coverageAmount);
            }
        }

        policy.claimsEnabled = false;
        policy.state = PolicyState.Claimed;
        policy.isSettled = true;
    }

    /**
     * @dev Mark trigger occurred and enable claims (called by authorized oracle)
     */
    function enableClaims(string memory policyId) external onlyAuthorizedOracle {
        require(policyExists[policyId], "Policy does not exist");
        Policy storage policy = policies[policyId];
        policy.claimsEnabled = true;
        emit TriggerMarked(policyId, msg.sender);
    }
    
    mapping(address => uint256) public withdrawableDeposits;
    mapping(address => uint256) public withdrawablePremiums;
    
    /**
     * @dev Mark deposit as withdrawable after policy expires (internal)
     */
    function _makeDepositWithdrawable(string memory policyId) internal {
        Policy storage policy = policies[policyId];
        
        require(block.timestamp > policy.endDate, "Policy not yet expired");
        require(policy.state != PolicyState.Draft, "Policy not funded");
        
        uint256 remainingDeposit = policy.totalDeposit - policy.totalClaims;
        if (remainingDeposit > 0) {
            withdrawableDeposits[policy.insurer] += remainingDeposit;
            policy.state = PolicyState.Expired;
            emit DepositWithdrawn(policyId, policy.insurer, remainingDeposit);
        }
    }
    
    /**
     * @dev Make premiums withdrawable for insurer (can be called anytime)
     */
    function makePremiumsWithdrawable(string memory /*policyId*/) external {
    }
    
    /**
     * @dev Insurer withdraws accumulated deposits from expired policies
     */
    function withdrawDeposits() external {
        uint256 amount = withdrawableDeposits[msg.sender];
        require(amount > 0, "No deposits to withdraw");
        
        withdrawableDeposits[msg.sender] = 0;
        payable(msg.sender).transfer(amount);
    }
    
    /**
     * @dev Insurer withdraws accumulated premiums
     */
    function withdrawPremiums() external {
        uint256 amount = withdrawablePremiums[msg.sender];
        require(amount > 0, "No premiums to withdraw");
        
        withdrawablePremiums[msg.sender] = 0;
        payable(msg.sender).transfer(amount);
    }
    
    /**
     * @dev Check and make deposits withdrawable for expired policies
     */
    function checkExpiredPolicy(string memory policyId) external {
        _makeDepositWithdrawable(policyId);
    }

    /**
     * @dev Withdraw remaining coverage for a single policy (after endDate)
     */
    function withdrawCoverageForPolicy(string calldata policyId) external onlyInsurer(policyId) {
        Policy storage policy = policies[policyId];
        require(block.timestamp > policy.endDate, "Policy not yet expired");
        require(policy.state != PolicyState.Draft, "Policy not funded");
        uint256 remainingDeposit = policy.totalDeposit - policy.totalClaims;
        require(remainingDeposit > 0, "No coverage to withdraw");
        policy.state = PolicyState.Expired;
        policy.totalClaims = policy.totalDeposit;
        payable(policy.insurer).transfer(remainingDeposit);
        emit DepositWithdrawn(policyId, policy.insurer, remainingDeposit);
    }
    
    /**
     * @dev Get basic policy info
     */
    function getPolicyInfo(string memory policyId) 
        external 
        view 
        returns (
            address insurer,
            uint256 coverageAmount,
            uint256 premiumAmount,
            uint256 maxQuantity,
            PolicyState state
        )
    {
        Policy storage policy = policies[policyId];
        return (
            policy.insurer,
            policy.coverageAmount,
            policy.premiumAmount,
            policy.maxQuantity,
            policy.state
        );
    }
    
    /**
     * @dev Get policy dates
     */
    function getPolicyDates(string memory policyId) 
        external 
        view 
        returns (uint256 startDate, uint256 endDate) 
    {
        Policy storage policy = policies[policyId];
        return (policy.startDate, policy.endDate);
    }
    
    /**
     * @dev Debug function to check who purchased a policy
     */
    function debugPolicyPurchases(string memory policyId, address[] memory addressesToCheck) 
        external 
        view 
        returns (bool[] memory results) 
    {
        Policy storage policy = policies[policyId];
        results = new bool[](addressesToCheck.length);
        
        for (uint i = 0; i < addressesToCheck.length; i++) {
            results[i] = policy.hasPurchased[addressesToCheck[i]];
        }
        
        return results;
    }
    
    /**
     * @dev Get policy financial info
     */
    function getPolicyFinancials(string memory policyId) 
        external 
        view 
        returns (
            uint256 soldQuantity,
            uint256 totalDeposit,
            uint256 totalPremiums,
            uint256 totalClaims,
            bool claimsEnabled
        )
    {
        Policy storage policy = policies[policyId];
        return (
            policy.soldQuantity,
            policy.totalDeposit,
            policy.totalPremiums,
            policy.totalClaims,
            policy.claimsEnabled
        );
    }
    
    /**
     * @dev Check if farmer has purchased policy
     */
    function hasPurchasedPolicy(string memory policyId, address farmer) 
        external 
        view 
        returns (bool) 
    {
        return policies[policyId].hasPurchased[farmer];
    }
    
    /**
     * @dev Check if farmer has claimed
     */
    function hasClaimedPolicy(string memory policyId, address farmer) 
        external 
        view 
        returns (bool) 
    {
        return policies[policyId].hasClaimed[farmer];
    }
    
    /**
     * @dev Get contract balance
     */
    function getContractBalance() external view returns (uint256) {
        return address(this).balance;
    }
    
    /**
     * @dev Get withdrawable amounts for insurer
     */
    function getWithdrawableAmounts(address insurer) 
        external 
        view 
        returns (uint256 deposits, uint256 premiums) 
    {
        return (withdrawableDeposits[insurer], withdrawablePremiums[insurer]);
    }
    
    /**
     * @dev Add authorized oracle for claim processing
     */
    function addAuthorizedOracle(address oracle) external onlyOwner {
        authorizedOracles[oracle] = true;
    }
    
    /**
     * @dev Remove authorized oracle
     */
    function removeAuthorizedOracle(address oracle) external onlyOwner {
        authorizedOracles[oracle] = false;
    }
    
    /**
     * @dev Get all policy IDs
     */
    function getAllPolicyIds() external view returns (string[] memory) {
        return policyIds;
    }
    
    /**
     * @dev Emergency withdraw (only owner)
     */
    function emergencyWithdraw() external onlyOwner {
        payable(owner).transfer(address(this).balance);
    }
}
