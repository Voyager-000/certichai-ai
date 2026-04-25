// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title CertiChain
 * @dev ERC-721 NFT certificate contract with batch minting and revocation
 */
contract CertiChain is ERC721, ERC721URIStorage, Ownable {

    uint256 private _tokenIdCounter;

    struct CertificateData {
        string studentName;
        string enrollmentNo;
        string course;
        string grade;
        string issueDate;
        string institutionId;
        bytes32 certHash;
        bool revoked;
        uint256 issuedAt;
    }

    mapping(uint256 => CertificateData) public certificates;
    mapping(bytes32 => uint256) public hashToTokenId;
    mapping(string => uint256) public enrollmentToTokenId;
    mapping(address => bool) public authorizedMinters;

    event CertificateMinted(
        uint256 indexed tokenId,
        address indexed recipient,
        string studentName,
        string enrollmentNo,
        string course,
        bytes32 certHash
    );
    event CertificateRevoked(uint256 indexed tokenId, string reason, uint256 revokedAt);
    event MinterAuthorized(address indexed minter, bool authorized);

    modifier onlyAuthorized() {
        require(owner() == msg.sender || authorizedMinters[msg.sender], "Not authorized");
        _;
    }

    constructor() ERC721("CertiChain Certificate", "CERT") Ownable(msg.sender) {}

    function setMinterAuthorization(address minter, bool authorized) external onlyOwner {
        authorizedMinters[minter] = authorized;
        emit MinterAuthorized(minter, authorized);
    }

    function mintCertificate(
        address recipient,
        string memory _tokenURI,
        string memory studentName,
        string memory enrollmentNo,
        string memory course,
        string memory grade,
        string memory issueDate,
        string memory institutionId
    ) public onlyAuthorized returns (uint256) {
        bytes32 certHash = keccak256(
            abi.encodePacked(studentName, enrollmentNo, course, grade, issueDate, institutionId)
        );
        require(hashToTokenId[certHash] == 0, "Duplicate certificate");

        _tokenIdCounter++;
        uint256 tokenId = _tokenIdCounter;

        _safeMint(recipient, tokenId);
        _setTokenURI(tokenId, _tokenURI);

        certificates[tokenId] = CertificateData({
            studentName: studentName,
            enrollmentNo: enrollmentNo,
            course: course,
            grade: grade,
            issueDate: issueDate,
            institutionId: institutionId,
            certHash: certHash,
            revoked: false,
            issuedAt: block.timestamp
        });

        hashToTokenId[certHash] = tokenId;
        enrollmentToTokenId[enrollmentNo] = tokenId;

        emit CertificateMinted(tokenId, recipient, studentName, enrollmentNo, course, certHash);
        return tokenId;
    }

    function batchMintCertificates(
        address[] memory recipients,
        string[] memory tokenURIs,
        string[] memory studentNames,
        string[] memory enrollmentNos,
        string[] memory courses,
        string[] memory grades,
        string[] memory issueDates,
        string memory institutionId
    ) external onlyAuthorized returns (uint256[] memory) {
        require(recipients.length <= 100, "Max 100 per batch");
        uint256[] memory tokenIds = new uint256[](recipients.length);
        for (uint256 i = 0; i < recipients.length; i++) {
            tokenIds[i] = mintCertificate(
                recipients[i], tokenURIs[i], studentNames[i],
                enrollmentNos[i], courses[i], grades[i], issueDates[i], institutionId
            );
        }
        return tokenIds;
    }

    function revokeCertificate(uint256 tokenId, string memory reason) external onlyAuthorized {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        require(!certificates[tokenId].revoked, "Already revoked");
        certificates[tokenId].revoked = true;
        emit CertificateRevoked(tokenId, reason, block.timestamp);
    }

    function verifyCertificateByHash(bytes32 certHash)
        external view returns (bool valid, uint256 tokenId, bool revoked)
    {
        tokenId = hashToTokenId[certHash];
        if (tokenId == 0) return (false, 0, false);
        revoked = certificates[tokenId].revoked;
        valid = !revoked;
    }

    function getCertificate(uint256 tokenId) external view returns (CertificateData memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        return certificates[tokenId];
    }

    function getTokenByEnrollment(string memory enrollmentNo) external view returns (uint256) {
        return enrollmentToTokenId[enrollmentNo];
    }

    function totalMinted() external view returns (uint256) {
        return _tokenIdCounter;
    }

    // Required overrides for OZ v5
    function tokenURI(uint256 tokenId) public view override(ERC721, ERC721URIStorage) returns (string memory) {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC721, ERC721URIStorage) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
