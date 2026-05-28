// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract CardDraw {
    string[52] private CARDS;
    mapping(address => uint8[]) public hand;
    mapping(address => mapping(uint8 => bool)) public collected;
    mapping(address => uint256) public totalDraws;
    uint256 public totalDrawsAll;

    constructor() {
        string[4] memory suits;
        suits[0] = unicode"♠";
        suits[1] = unicode"♥";
        suits[2] = unicode"♦";
        suits[3] = unicode"♣";
        string[13] memory ranks = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
        for (uint8 s = 0; s < 4; s++) {
            for (uint8 r = 0; r < 13; r++) {
                CARDS[s * 13 + r] = string(abi.encodePacked(ranks[r], suits[s]));
            }
        }
    }

    function draw() external payable returns (uint8 cardIdx, string memory cardName) {
        require(msg.value >= 0.001 ether, "Min 0.001");
        cardIdx = uint8(uint256(keccak256(abi.encodePacked(block.timestamp, block.prevrandao, msg.sender, totalDraws[msg.sender]))) % 52);
        cardName = CARDS[cardIdx];
        hand[msg.sender].push(cardIdx);
        if (!collected[msg.sender][cardIdx]) collected[msg.sender][cardIdx] = true;
        totalDraws[msg.sender]++;
        totalDrawsAll++;
    }

    function getHand(address addr) external view returns (uint8[] memory) { return hand[addr]; }
    function getCardName(uint8 idx) external view returns (string memory) { return CARDS[idx]; }
    function totalCards() external pure returns (uint256) { return 52; }
}
