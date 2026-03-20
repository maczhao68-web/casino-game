/**
 * Crash 游戏核心算法
 * 基于 SHA256 哈希链的可证明公平系统
 */

const crypto = require('crypto');

/**
 * 计算崩溃倍率
 * @param {string} hash - SHA256 哈希值（十六进制）
 * @param {number} houseEdge - 庄家优势（默认 99，即 1% 优势）
 * @returns {number} 崩溃倍率
 */
function calculateCrashMultiplier(hash, houseEdge = 99) {
  // 核心算法三行代码
  const truncatedHash = hash.slice(0, 13); // 取前13位十六进制
  const randomValue = parseInt(truncatedHash, 16) / Math.pow(16, 13); // 转换为0-1随机数
  const multiplier = Math.max(1, Math.floor(houseEdge / (1 - randomValue)) / 100); // 计算倍率
  
  return multiplier;
}

/**
 * 生成哈希链
 * @param {number} length - 链长度
 * @param {string} seed - 初始种子（可选）
 * @returns {Array<string>} 哈希链数组（从最新到最旧）
 */
function generateHashChain(length, seed = null) {
  const chain = [];
  
  // 生成初始种子
  let currentHash = seed || crypto.randomBytes(32).toString('hex');
  
  // 从后向前生成哈希链
  for (let i = 0; i < length; i++) {
    chain.unshift(currentHash); // 添加到数组开头
    currentHash = crypto.createHash('sha256').update(currentHash).digest('hex');
  }
  
  return chain;
}

/**
 * 验证哈希链的连续性
 * @param {string} currentHash - 当前哈希
 * @param {string} nextHash - 下一个哈希
 * @returns {boolean} 验证结果
 */
function verifyHashChain(currentHash, nextHash) {
  const computedNext = crypto.createHash('sha256').update(currentHash).digest('hex');
  return computedNext === nextHash;
}

/**
 * 生成加盐哈希
 * @param {string} hash - 原始哈希
 * @param {string} salt - 盐值
 * @returns {string} 加盐后的哈希
 */
function generateSaltedHash(hash, salt) {
  return crypto.createHash('sha256').update(hash + salt).digest('hex');
}

/**
 * 计算游戏结果的概率分布
 * @param {number} targetMultiplier - 目标倍率
 * @param {number} houseEdge - 庄家优势
 * @returns {number} 达到目标倍率的概率
 */
function calculateProbability(targetMultiplier, houseEdge = 99) {
  // P(X >= target) = 1 - (houseEdge / (100 * target))
  return Math.max(0, 1 - (houseEdge / (100 * targetMultiplier)));
}

/**
 * 生成游戏配置常量
 */
const GAME_CONFIG = {
  MIN_MULTIPLIER: 1.0102,      // 最小倍率
  MAX_MULTIPLIER_BASE: 9900,   // 最大倍率基数
  DEFAULT_HOUSE_EDGE: 99,      // 默认庄家优势（99%）
  UPDATE_INTERVAL: 100,        // 倍率更新间隔（毫秒）
  BETTING_TIME: 10000,          // 下注时间（毫秒）
  HASH_CHAIN_LENGTH: 1000,     // 哈希链长度
  GAME_NAMESPACE: '/g/cm',     // 游戏命名空间
  SALT: '0000000000000000000301e2801a9a9598bfb114e574a91a887f2132f33047e6', // 盐值
};

module.exports = {
  calculateCrashMultiplier,
  generateHashChain,
  verifyHashChain,
  generateSaltedHash,
  calculateProbability,
  GAME_CONFIG,
};
