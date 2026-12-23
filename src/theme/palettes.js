// 雰囲気ごとの最初の配色。balls は玉の色、玉の文字色は明るさから自動で決まる。
// ネオンでは balls の1色目が、文字の光とグリッドの光る色にもなる。
export const PALETTES = {
  pop: [
    { bg: '#ff6b35', ink: '#2b0a00', balls: ['#ffe3d3', '#2b0a00', '#ffc21a', '#b92e08'] },
    { bg: '#1f4bff', ink: '#ffffff', balls: ['#ffffff', '#ffd93b', '#ff7ab8', '#0b1c66'] },
    { bg: '#ffd93b', ink: '#2a2000', balls: ['#ff5a3c', '#fffbe6', '#2a2000', '#14807b'] },
    { bg: '#00575c', ink: '#eafff9', balls: ['#ff8a5c', '#d8fff0', '#ffcf33', '#002c30'] },
    { bg: '#ff9ecb', ink: '#3d0423', balls: ['#d60d58', '#ffffff', '#3d0423', '#ffe45c'] },
    { bg: '#f7f7f2', ink: '#111111', balls: ['#ff3b30', '#1f4bff', '#ffc800', '#111111'] },
    { bg: '#17151f', ink: '#f4efe6', balls: ['#ff5d5d', '#f4efe6', '#5ec8ff', '#ffd166'] },
  ],
  neon: [
    { bg: '#050505', ink: '#ffffff', balls: ['#ff2d9b', '#22e6ff', '#ffffff'] },
    { bg: '#050505', ink: '#ffffff', balls: ['#39ff88', '#e8ff3a', '#ffffff'] },
    { bg: '#050505', ink: '#ffffff', balls: ['#ff4a2e', '#ffb020', '#ff3d8f'] },
    { bg: '#050505', ink: '#ffffff', balls: ['#5b7bff', '#c04dff', '#2ff3e0'] },
  ],
  dot: [
    { bg: '#9bbc0f', ink: '#0f380f', balls: ['#306230', '#e3f2a0', '#0f380f', '#6d8f1c'] },
    { bg: '#1d2b53', ink: '#fff1e8', balls: ['#ff004d', '#ffec27', '#29adff', '#00e436'] },
    { bg: '#5fcde4', ink: '#222034', balls: ['#d13b3b', '#fbf236', '#ffffff', '#6abe30'] },
    { bg: '#45283c', ink: '#ffe9c9', balls: ['#df7126', '#d95763', '#fbf236', '#5b6ee1'] },
    { bg: '#ffccaa', ink: '#5f1f3a', balls: ['#ff77a8', '#7e2553', '#83769c', '#ffffff'] },
  ],
  blueprint: [
    { bg: '#12459c', ink: '#f2f7ff', balls: ['#ffffff', '#ffd84d', '#6fe0ff', '#ff9d8a'] },
    { bg: '#0d1f33', ink: '#e4f0fa', balls: ['#5cc8ff', '#e4f0fa', '#ffb454', '#7de8a6'] },
    { bg: '#f1f4f6', ink: '#17407f', balls: ['#17407f', '#c9302a', '#0b7a63', '#8a5a00'] },
    { bg: '#1c4a41', ink: '#f0fff8', balls: ['#ffffff', '#ffe27a', '#ff9f9f', '#86f0d0'] },
  ],
  sumi: [
    { bg: '#f3ecdb', ink: '#1e1a17', balls: ['#c2321f', '#1e1a17', '#857d70', '#cbbfa6'] },
    { bg: '#eef0ec', ink: '#14284a', balls: ['#1f4a86', '#14284a', '#7f95b0', '#c23a2b'] },
    { bg: '#1c1a19', ink: '#f3ecdb', balls: ['#c9a24a', '#f3ecdb', '#8c857a', '#b83a26'] },
    { bg: '#f6e4e0', ink: '#3a1a24', balls: ['#b8344f', '#3a1a24', '#e09aa6', '#8a7a76'] },
    { bg: '#e6ead6', ink: '#1f2a17', balls: ['#4f7030', '#1f2a17', '#9aa67c', '#b8482a'] },
  ],
  space: [
    { bg: '#05060f', ink: '#eef2ff', balls: ['#ff9a62', '#6aa8ff', '#f2dca6', '#b58cff'] },
    { bg: '#0b0518', ink: '#fbeeff', balls: ['#ff6fa8', '#9a7bff', '#5fe0ea', '#ffd08a'] },
    { bg: '#03100f', ink: '#eafff8', balls: ['#4fe0b0', '#b6f06a', '#5cb8ff', '#f4e6c8'] },
    { bg: '#120706', ink: '#fff1e6', balls: ['#ff6a4a', '#ffbd5c', '#d9c2b0', '#8fa8d8'] },
  ],
  deep: [
    { bg: '#04202f', ink: '#e2fbff', balls: ['#4fe3e0', '#ff8fb8', '#ffd88a', '#8fa6ff'] },
    { bg: '#0a1238', ink: '#e8ecff', balls: ['#6f9bff', '#7ff0d0', '#e08bff', '#ffc7a0'] },
    { bg: '#042a26', ink: '#eafff4', balls: ['#6ff0a8', '#5fd0ff', '#fff09a', '#ff9f9a'] },
    { bg: '#1a0b30', ink: '#f8ebff', balls: ['#c58bff', '#5fe8f0', '#ff8ac2', '#ffe0a0'] },
  ],
  press: [ // ローラーが上から通るあいだも文字が読めるよう、どれも明るい紙にする
    { bg: '#f2e8d2', ink: '#23211f', balls: ['#c8402c', '#23211f', '#2f6f8f', '#d99a2b'] },
    { bg: '#e6ebe6', ink: '#16323f', balls: ['#16323f', '#e2694a', '#5f8f7a', '#e0b04a'] },
    { bg: '#e2c9a0', ink: '#2c1a12', balls: ['#8f2a20', '#2c1a12', '#f4ead2', '#3f6a58'] },
    { bg: '#f3dcd4', ink: '#2a2440', balls: ['#2f3f8f', '#e0533f', '#2a2440', '#e8a23c'] },
  ],
  tunnel: [ // 背景色が奥の色、それを少し明るくしたものがトンネルの壁の色になる
    { bg: '#0a0c1c', ink: '#f2f5ff', balls: ['#ff4f7b', '#ffb443', '#3fd6ff', '#8f7bff'] },
    { bg: '#04161a', ink: '#eafffb', balls: ['#2ff0b8', '#f2ff5e', '#38a8ff', '#ff7a6b'] },
    { bg: '#e9ecf2', ink: '#1a1e2c', balls: ['#ff5b3d', '#2f6bff', '#ffbe2e', '#1a1e2c'] }, // 白い通路
    { bg: '#1c0716', ink: '#fff0f6', balls: ['#ff3f8e', '#ff9a4a', '#c06bff', '#ffe08a'] },
    { bg: '#0d0d0f', ink: '#fbf7ee', balls: ['#ffc23d', '#fbf7ee', '#ff6b35', '#8d8f98'] },
    { bg: '#0b1440', ink: '#eef3ff', balls: ['#5b8cff', '#7df0ff', '#ff86c8', '#ffd76a'] },
  ],
  meadow: [ // 背景色が空、1色目が草、残りが花の色になる。暗い背景は夜
    { bg: '#bfe5f6', ink: '#15364a', balls: ['#7cc65c', '#ff86a8', '#ffd24f', '#ffffff'] }, // 春
    { bg: '#7fcdf0', ink: '#0d2c48', balls: ['#43ad62', '#ffcf33', '#ff7f50', '#f6fbff'] }, // 夏
    { bg: '#ffbd94', ink: '#47182c', balls: ['#c98a45', '#e9524a', '#ffe27a', '#8a4f9e'] }, // 夕焼け
    { bg: '#17224e', ink: '#f1f4ff', balls: ['#3d8f86', '#ffe08a', '#93b6ff', '#ff9ecb'] }, // 星の夜
    { bg: '#e4d8f8', ink: '#34205a', balls: ['#9f86d8', '#ff9fc4', '#fff2b8', '#6f8fe8'] }, // ラベンダー
    { bg: '#dbeaf4', ink: '#1c3348', balls: ['#e6f0f7', '#e2546a', '#6fa6dc', '#f4b942'] }, // 雪
  ],
  ripple: [ // 壁のタイルが背景色になる
    { bg: '#f1ece4', ink: '#2a2523', balls: ['#ff6a4d', '#ffb92e', '#2fa79b', '#3c4a86'] },
    { bg: '#2a3270', ink: '#f4f5ff', balls: ['#ff7d6b', '#ffd166', '#6fe0d0', '#b3a4ff'] },
    { bg: '#f5c6c0', ink: '#4a1726', balls: ['#d8344f', '#fff4ea', '#ff9a3d', '#7a4b94'] },
    { bg: '#1d5249', ink: '#effff6', balls: ['#ffc857', '#ff7f6a', '#a6f0c6', '#f4efe2'] },
    { bg: '#bcdcf0', ink: '#14304a', balls: ['#2f74d0', '#ff7a59', '#ffffff', '#ffc93d'] },
    { bg: '#f7c74f', ink: '#3a2308', balls: ['#e8452f', '#fff6df', '#2f7f86', '#7a3b2a'] },
    { bg: '#26262e', ink: '#f6f4f0', balls: ['#ff5f57', '#f6f4f0', '#ffbf3f', '#6c8cff'] },
  ],
  glass: [
    { bg: '#e3ecf7', ink: '#1c2b45', balls: ['#ff86ad', '#5bb4ff', '#ffc94d', '#58d3a8'] },
    { bg: '#171a35', ink: '#f1f3ff', balls: ['#8f7bff', '#ff7ac0', '#46d5ff', '#ffd27a'] },
    { bg: '#fbe9dd', ink: '#47202a', balls: ['#ff7d5e', '#ffb84a', '#c17bff', '#4fc6c6'] },
    { bg: '#0e2f33', ink: '#e9fffb', balls: ['#3fe0c0', '#a5f06a', '#5fb6ff', '#ff9a8a'] },
  ],
};

// 以前の最初の配色。保存データに手つかずで残っていたら、同じ位置の新しい配色に置き換える
export const RETIRED = {
  neon: [
    { bg: '#0b0620', ink: '#fdf3ff', balls: ['#ff2fb9', '#19e3ff', '#faff3d', '#9d5bff'] },
    { bg: '#02140f', ink: '#eafff2', balls: ['#2bff88', '#d4ff3a', '#14d8ff', '#ff5fa2'] },
    { bg: '#170307', ink: '#fff3ec', balls: ['#ff3b3b', '#ff9d1e', '#ffe84a', '#ff4fd0'] },
    { bg: '#030c24', ink: '#eef6ff', balls: ['#3f8bff', '#ff4df0', '#27f0e0', '#ffffff'] },
  ],
};
