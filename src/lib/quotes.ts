export const quotes = [
  { text: "简单是终极的复杂。", author: "达·芬奇" },
  { text: "少即是多。", author: "密斯·凡德罗" },
  { text: "设计不只是它看起来如何，而是它如何工作。", author: "乔布斯" },
  { text: "最好的设计工具是一块橡皮。", author: "佚名" },
  { text: "每一个大师都曾是初学者。", author: "佚名" },
  { text: "好的代码是写给人类看的。", author: "Martin Fowler" },
  { text: "简洁是智慧的灵魂。", author: "莎士比亚" },
  { text: "细节决定成败。", author: "佚名" },
  { text: "不要等待机会，而要创造机会。", author: "佚名" },
  { text: "行动是一切成功的起点。", author: "毕加索" },
  { text: "你的时间有限，不要浪费在重复别人的生活上。", author: "乔布斯" },
  { text: "想象力比知识更重要。", author: "爱因斯坦" },
  { text: "今天就是你昨天担心的明天。", author: "佚名" },
  { text: "最好的投资就是投资自己。", author: "巴菲特" },
  { text: "在混乱中寻找秩序。", author: "佚名" },
  { text: "专注是把事情做好的唯一方式。", author: "佚名" },
  { text: "创造是你留给世界的指纹。", author: "佚名" },
  { text: "优雅是拒绝的艺术。", author: "佚名" },
  { text: "空白不是无，而是呼吸。", author: "原研哉" },
  { text: "缓慢即是流畅，流畅即是快速。", author: "围棋谚语" },
  { text: "你所专注的事物会增长。", author: "佚名" },
  { text: "数字世界也需要温度。", author: "佚名" },
  { text: "真正的自由是掌控自己的注意力。", author: "佚名" },
  { text: "形式服从功能。", author: "Louis Sullivan" },
  { text: "不完美是一种美。", author: "佚名" },
  { text: "静水深流。", author: "老子" },
  { text: "万物皆有其时。", author: "佚名" },
  { text: "最大的风险是不冒任何风险。", author: "扎克伯格" },
  { text: "知识是宝库，实践是钥匙。", author: "佚名" },
  { text: "没有风暴，船帆不过是一块布。", author: "雨果" },
  { text: "独自前行可以走得快，结伴同行可以走得远。", author: "非洲谚语" },
  { text: "未来属于那些相信梦想之美的人。", author: "埃莉诺·罗斯福" },
];

export function getDailyQuote(): { text: string; author: string } {
  const today = new Date().toDateString();
  let seed = 0;
  for (let i = 0; i < today.length; i++) {
    seed = ((seed << 5) - seed) + today.charCodeAt(i);
    seed |= 0;
  }
  const index = Math.abs(seed) % quotes.length;
  return quotes[index];
}