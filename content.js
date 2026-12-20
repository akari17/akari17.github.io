// 替换成真实资料后关闭示例标记。城市与时区会同步更新首页和联系页。
export const profile = {
  demo: true,
  name: 'Akari',
  city: 'Shanghai',
  country: 'CN',
  zone: 'Asia/Shanghai',
  email: 'akari@example.com',
  wechat: 'akari_demo',
  role: 'Visual designer',
  bio: '我喜欢逛旧唱片店，收集包装纸和演出票根。做设计时，我把这些日常看到的颜色、字形和纹理，重新拼进海报、插画与独立出版物里。',
  experience: [
    { period: '2024 — 至今', title: '独立视觉设计师', detail: '音乐视觉、海报与插画' },
    { period: '2022 — 2024', title: '平面设计师', detail: '品牌识别与出版物设计' },
  ],
  education: [
    { period: '2018 — 2022', title: '视觉传达设计', detail: '艺术学学士' },
  ],
  tools: ['Illustrator', 'Photoshop', 'InDesign', 'Figma'],
}

// id 同时用作详情链接，新增作品只需在这里添加一项。图片路径相对于 assets。
export const works = [
  {
    id: 'phase', name: 'Phase', category: 'Poster', year: '2026',
    image: 'phase.svg', alt: '橘红底上的 PHASE 字样与黑白偏心圆环',
    title: '把低频的震动印出来',
    description: '为电子音乐派对构思的主海报。字母向前倾斜，圆环的中心逐渐偏移。两种节奏挤在同一张纸上，像一段慢慢加速的鼓点。',
    palette: ['#ff552d', '#151412', '#f8efde'],
  },
  {
    id: 'drift', name: 'Drift', category: 'Editorial', year: '2026',
    image: 'drift.webp', alt: '蓝天下穿着黄色运动外套的短发模特',
    title: '风经过的那一秒',
    description: '一组运动服饰杂志的封面构想。低机位让天空铺满画面，明黄的衣领从下方切进来。只留下几缕被风吹散的头发，带出人物转身时的速度。',
    palette: ['#123e81', '#ffdc35', '#171418'],
  },
  {
    id: 'koi', name: 'Koi', category: 'Illustration', year: '2025',
    image: 'koi.webp', alt: '紫色底上的两尾游动的锦鲤',
    title: '双鱼之间的留白',
    description: '两尾锦鲤沿着相反的方向游动，鱼尾的线条在中间围出一片静水。用黑色刻线表现鳞片，只在少数地方点上朱红，让视线跟着鱼群绕一圈。',
    palette: ['#af98fa', '#ff5139', '#f5eddc'],
  },
  {
    id: 'offbeat', name: 'Offbeat', category: 'Poster', year: '2025',
    image: 'portrait.webp', alt: '黑白网点人物与斜排大字拼贴的独立音乐海报',
    title: '错开半拍',
    description: '给独立音乐夜做的一张拼贴海报。把人像拆成粗细不一的黑白网点，再将眼镜单独套印成橘红色。海报的手写笔触也延续到了作品集首页。',
    palette: ['#bda5ff', '#1a1817', '#ff552f'],
  },
]
