# 🌾 Zero-Knowledge Harvest Yield Reporting for Aid Planning

Welcome to a privacy-preserving solution for agricultural aid distribution! This project enables farmers to report harvest yields using zero-knowledge proofs on the Stacks blockchain, allowing aid organizations to plan distributions based on verifiable aggregated data without revealing individual farmers' sensitive information.

## ✨ Features

🔒 Submit yield reports with zero-knowledge proofs for privacy  
📊 Aggregate total yields across regions for accurate aid planning  
✅ Verify proof validity without exposing underlying data  
🌍 Regional grouping for targeted aid allocation  
💰 Incentive tokens for honest reporting  
⚖️ Dispute resolution for challenged reports  
📈 Immutable audit trail for transparency  
🚫 Prevent fraudulent or duplicate submissions  

## 🛠 How It Works

This project uses 8 smart contracts written in Clarity to handle registration, reporting, verification, aggregation, incentives, governance, disputes, and aid querying. It solves the real-world problem of inaccurate or manipulated harvest reporting in aid-dependent regions, where farmers may fear reprisals or competitive disadvantages from full disclosure. Zero-knowledge proofs ensure privacy while enabling trustworthy aggregates for NGOs, governments, and relief organizations.

**For Farmers**  
- Register your farm with basic details (e.g., region).  
- Generate a zero-knowledge proof of your harvest yield (using off-chain tools like zk-SNARKs compatible with Clarity).  
- Submit the proof via the reporting contract.  
- Earn incentive tokens upon successful verification.  

**For Aid Planners**  
- Query aggregated yields by region to inform aid decisions.  
- Verify the integrity of aggregates without accessing individual data.  
- Participate in governance to update parameters like proof circuits.  

**For Verifiers/ Auditors**  
- Check proof validity for any submission.  
- Initiate disputes if fraud is suspected.  

## 📂 Smart Contracts Overview

1. **FarmerRegistry.clar**: Handles farmer registration, storing hashed identities and regions to prevent duplicates.  
2. **YieldReporter.clar**: Allows submission of zero-knowledge proofs for harvest yields, enforcing format and uniqueness.  
3. **ZKVerifier.clar**: Verifies submitted proofs against predefined circuits (e.g., yield range proofs).  
4. **YieldAggregator.clar**: Computes privacy-preserving aggregates (e.g., sums per region) using verified data.  
5. **IncentiveToken.clar**: Manages fungible tokens rewarded for valid reports, with staking for long-term honesty.  
6. **Governance.clar**: Enables DAO-style voting for updating proof parameters or regional boundaries.  
7. **DisputeResolver.clar**: Processes challenges to reports, with slashing mechanisms for bad actors.  
8. **AidQuery.clar**: Provides read-only interfaces for aid organizations to fetch aggregated data and audit trails.  

## 🚀 Getting Started

1. Install the Clarity development tools (e.g., Clarinet).  
2. Deploy the contracts in sequence: Start with FarmerRegistry and IncentiveToken, then link dependencies.  
3. For testing: Use sample ZK circuits (integrate with libraries like circom for proof generation).  
4. Interact via the Stacks wallet or API—e.g., call `register-farmer` with your region code.  

This setup ensures scalable, secure aid planning while empowering farmers with privacy! For full code and deployment scripts, check the repo.