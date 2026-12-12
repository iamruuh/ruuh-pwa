// One entry per hostname. Edit names, icons and start pages here.
// Hostnames not listed (www, i, …) pass through untouched.

export const THEME = {
  background: '#101010',
  theme: '#101010',
};

// Bump this after replacing icon files so phones fetch the new ones.
export const ICON_VERSION = '1';

export const SITES = {
  // The main blog is served at www.ruuh.app (ruuh.app redirects there).
  'www.ruuh.app': {
    icon: 'ruuh',
    name: '𝗥𝗨𝗨𝗛.𝖺𝗉𝗉',
    shortName: '𝗥𝗨𝗨𝗛',
    start: '/',
  },
  'shop.ruuh.app': {
    icon: 'shop',
    name: '𝗥𝗨𝗨𝗛 𝑎𝑝𝑝𝑎𝑟𝑒𝑙',
    shortName: '𝚜𝚑𝚘𝚙 𝗥𝗨𝗨𝗛',
    start: '/',
  },
  'rocket.ruuh.app': {
    icon: 'rocket',
    name: 'Rocket 🚀 Logistics',
    shortName: 'Rocket 🚀',
    start: '/',
  },
  'share.ruuh.app': {
    icon: 'share',
    name: '𝑠ℎ𝑎𝑟𝑒𝑑 𝑏𝑦 𝗥𝗨𝗨𝗛',
    shortName: '♥️ 𝑏𝑦 𝗥𝗨𝗨𝗛',
    start: '/p/list.html',
    // Every /p/ page installs as its own app, named after the page title.
    perPage: true,
    // Optional: if Blogger shows titles as "Blog name: Page", put the exact
    // blog name here and the Worker strips the prefix.
    // blogTitle: '',
  },
};
