// three.js 載入時會移除名稱中的「.」（foot.L → footL），統一正規化後比對
export const normBone = (n) => n.toLowerCase().replace(/[^a-z0-9_]/g, '');
