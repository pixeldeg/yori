// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts@5.0.2/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts@5.0.2/token/common/ERC2981.sol";
import "@openzeppelin/contracts@5.0.2/access/Ownable.sol";
import "@openzeppelin/contracts@5.0.2/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts@5.0.2/utils/Strings.sol";

/// @title YORI
/// @notice 3,333 supply. Phases: GTD -> FCFS -> Public. Open to everyone in every phase (no allowlist).
///         Trading locked until owner unlocks.
contract YORI is ERC721, ERC2981, Ownable, ReentrancyGuard {
    using Strings for uint256;

    // ---- supply / sale config ----
    uint256 public maxSupply;
    uint256 public totalMinted;
    uint256 public mintPrice;          // wei per NFT
    address public treasury;           // every mint payment is forwarded here instantly
    uint256 public constant MAX_PER_TX = 50;

    // ---- timing (phase 1 = GTD, 2 = FCFS, 3 = Public) ----
    uint64 public mintStart;           // unix seconds, 0 = not scheduled
    uint64 public gtdDuration = 3600;  // 1 hour
    uint64 public fcfsDuration = 3600; // 1 hour

    // ---- per wallet limits (public phase has no limit) ----
    uint256 public gtdLimit = 5;
    uint256 public fcfsLimit = 5;
    mapping(address => uint256) public mintedGtd;
    mapping(address => uint256) public mintedFcfs;

    // ---- switches ----
    bool public paused;
    bool public tradingLocked = true;
    bool public enforceRoyalties = true;
    mapping(address => bool) public allowedOperators;

    string private _baseTokenURI;
    string public contractURI;

    event Minted(address indexed to, uint256 firstId, uint256 qty, uint8 phase);

    constructor(
        string memory name_,
        string memory symbol_,
        address treasury_,
        uint256 maxSupply_,
        uint256 mintPrice_,
        uint96 royaltyBps_
    ) ERC721(name_, symbol_) Ownable(msg.sender) {
        require(treasury_ != address(0), "Zero treasury");
        require(royaltyBps_ <= 1000, "Royalty too high");
        treasury = treasury_;
        maxSupply = maxSupply_;
        mintPrice = mintPrice_;
        _setDefaultRoyalty(treasury_, royaltyBps_);
    }

    // =========================================================
    //  MINT
    // =========================================================
    function phase() public view returns (uint8) {
        if (mintStart == 0 || block.timestamp < mintStart) return 0;
        uint256 gtdEnd = uint256(mintStart) + gtdDuration;
        if (block.timestamp < gtdEnd) return 1;
        if (block.timestamp < gtdEnd + fcfsDuration) return 2;
        return 3;
    }

    function mint(uint256 qty) external payable nonReentrant {
        require(!paused, "Mint paused");
        require(qty > 0 && qty <= MAX_PER_TX, "Bad quantity");
        require(totalMinted + qty <= maxSupply, "Sold out");
        require(msg.value == mintPrice * qty, "Wrong payment");

        uint8 p = phase();
        require(p != 0, "Mint not started");

        if (p == 1) {
            require(mintedGtd[msg.sender] + qty <= gtdLimit, "GTD limit reached");
            mintedGtd[msg.sender] += qty;
        } else if (p == 2) {
            require(mintedFcfs[msg.sender] + qty <= fcfsLimit, "FCFS limit reached");
            mintedFcfs[msg.sender] += qty;
        }

        uint256 first = totalMinted + 1;
        totalMinted += qty;
        for (uint256 i = 0; i < qty; i++) {
            _mint(msg.sender, first + i);
        }
        emit Minted(msg.sender, first, qty, p);

        if (msg.value > 0) {
            (bool ok, ) = treasury.call{value: msg.value}("");
            require(ok, "Payout failed");
        }
    }

    /// @notice One call for the website: everything it needs to draw the page.
    function mintInfo()
        external
        view
        returns (uint256, uint256, uint256, uint256, uint256, uint256, bool, bool)
    {
        uint256 gtdEnd = mintStart == 0 ? 0 : uint256(mintStart) + gtdDuration;
        uint256 fcfsEnd = mintStart == 0 ? 0 : gtdEnd + fcfsDuration;
        return (totalMinted, maxSupply, mintPrice, mintStart, gtdEnd, fcfsEnd, paused, tradingLocked);
    }

    // =========================================================
    //  OWNER: sale controls
    // =========================================================
    /// @notice Set start time (unix seconds) and the GTD / FCFS window lengths (seconds).
    function setTimes(uint64 start, uint64 gtdSeconds, uint64 fcfsSeconds) external onlyOwner {
        mintStart = start;
        gtdDuration = gtdSeconds;
        fcfsDuration = fcfsSeconds;
    }

    /// @notice Burn-free supply cut. Can only lower the cap, never below what is already minted.
    function cutSupply(uint256 newMax) external onlyOwner {
        require(newMax >= totalMinted, "Below minted");
        require(newMax < maxSupply, "Can only decrease");
        maxSupply = newMax;
    }

    function setLimits(uint256 gtdMax, uint256 fcfsMax) external onlyOwner {
        gtdLimit = gtdMax;
        fcfsLimit = fcfsMax;
    }

    function setMintPrice(uint256 weiPerNft) external onlyOwner { mintPrice = weiPerNft; }
    function setPaused(bool v) external onlyOwner { paused = v; }

    function setTreasury(address t) external onlyOwner {
        require(t != address(0), "Zero treasury");
        treasury = t;
    }

    // =========================================================
    //  OWNER: trading + royalties
    // =========================================================
    /// @notice true = holders cannot transfer or approve. Minting still works.
    function setTradingLocked(bool v) external onlyOwner { tradingLocked = v; }

    /// @notice true = holders can only approve operators (marketplaces) that you allowed.
    function setEnforceRoyalties(bool v) external onlyOwner { enforceRoyalties = v; }

    function setOperator(address op, bool allowed) external onlyOwner { allowedOperators[op] = allowed; }

    function setRoyalty(address receiver, uint96 bps) external onlyOwner {
        require(bps <= 1000, "Royalty too high");
        _setDefaultRoyalty(receiver, bps);
    }

    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        address from = _ownerOf(tokenId);
        if (tradingLocked && from != address(0) && to != address(0)) revert("Trading locked");
        return super._update(to, tokenId, auth);
    }

    function approve(address to, uint256 tokenId) public override {
        if (to != address(0)) _checkOperator(to);
        super.approve(to, tokenId);
    }

    function setApprovalForAll(address operator, bool approved) public override {
        if (approved) _checkOperator(operator);
        super.setApprovalForAll(operator, approved);
    }

    function _checkOperator(address op) private view {
        require(!tradingLocked, "Trading locked");
        require(!enforceRoyalties || allowedOperators[op], "Operator not allowed");
    }

    // =========================================================
    //  METADATA
    // =========================================================
    function setBaseURI(string calldata uri) external onlyOwner { _baseTokenURI = uri; }
    function setContractURI(string calldata uri) external onlyOwner { contractURI = uri; }

    function tokenURI(uint256 id) public view override returns (string memory) {
        _requireOwned(id);
        string memory b = _baseTokenURI;
        return bytes(b).length > 0 ? string.concat(b, id.toString()) : "";
    }

    function supportsInterface(bytes4 id) public view override(ERC721, ERC2981) returns (bool) {
        return super.supportsInterface(id);
    }
}
