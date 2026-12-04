export type ShopItem = {
  name: string;
  image: string;
  href?: string;
  /** Slug of the artist page this belongs to (see artists.ts). Omit for Counterculture's own merch. */
  artist?: string;
};

// Artwork pulled from the Counterculture Square store. Images are served
// locally rather than hotlinked from the store CDN.
export const shopItems: ShopItem[] = [
  {
    name: "COUNTERCULTURE - MLB DNB TEE",
    image: "/assets/shop/mlb-dnb-tee.jpg",
    href: "https://counterculture-store.square.site/product/counterculture-mlb-dnb-tee/XJBJQHBEWX72QM274XNQWE65"
  },
  {
    name: "COUNTERCULTURE - ORIGINAL PIRATE MATERIAL HOODIE",
    image: "/assets/shop/opm-hoodie.jpg",
    href: "https://counterculture-store.square.site/product/counterculture-original-pirate-material-hoodie/WKQHZAS2SNK4LZJVOVL7RMVQ"
  },
  {
    name: "COUNTERCULTURE - ORIGINAL PIRATE MATERIAL TEE",
    image: "/assets/shop/opm-tee.jpg",
    href: "https://counterculture-store.square.site/product/counterculture-original-pirate-material-tee/LEVUHI4EPUOHYIJAAVZTZ5BW"
  },
  {
    name: "JNR STAX - TOTE BAG",
    image: "/assets/shop/jnr-stax-tote.jpg",
    href: "https://counterculture-store.square.site/product/jnr-stax-tote-bag/QRK4AQCUQAT27KNOPNCMTWYI",
    artist: "jnr-stax"
  },
  {
    name: "COUNTERCULTURE - DUBPLATE STYLE SWEATSHIRT",
    image: "/assets/shop/dubplate-style-sweatshirt.jpg",
    href: "https://counterculture-store.square.site/product/counterculture-dubplate-style-sweatshirt/SLBNGZCPME27YILFJR4XAUZS"
  },
  {
    name: "ANYTHING TEST DEAD - SWEATSHIRT",
    image: "/assets/shop/anything-test-dead-sweatshirt.jpg",
    href: "https://counterculture-store.square.site/product/anything-test-dead-sweatshirt/2PEUWWPDVGCOX6Q2GU2WUHL3"
  },
  {
    name: "DYZLEXIC - TEE",
    image: "/assets/shop/dyzlexic-tee.jpg",
    href: "https://counterculture-store.square.site/product/dyzlexic-tee/NLW2IQTUXD6JAYTANEJRI4J7",
    artist: "dyzlexic"
  },
  {
    name: "DYZLEXIC - DROP ARM TANK",
    image: "/assets/shop/dyzlexic-tank.jpg",
    href: "https://counterculture-store.square.site/product/dyzlexic-drop-arm-tank/OEX2AW5CQEXOXQLQAFQT26CY",
    artist: "dyzlexic"
  },
  {
    name: "DJ LICKWEED - HEAVY METAL BASS HEAD VOL.1 TEE",
    image: "/assets/shop/dj-lickweed-tee.jpg",
    href: "https://counterculture-store.square.site/product/dj-lickweed-heavy-metal-bass-head-vol-1-tee/54YOOV7WW6O4CTVJSKOSP324",
    artist: "dj-lickweed"
  },
  {
    name: "DJ LICKWEED - HEAVY METAL BASS HEAD HOODIE",
    image: "/assets/shop/dj-lickweed-hoodie.jpg",
    href: "https://counterculture-store.square.site/product/dj-lickweed-heavy-metal-bass-head-hoodie/TKUFYCSLFRTHLFMPKR627QSP",
    artist: "dj-lickweed"
  },
  {
    name: "DJ TEA MONEY - TEE",
    image: "/assets/shop/dj-tea-money-tee.jpg",
    href: "https://counterculture-store.square.site/product/dj-tea-money-tee/KFIOUYO46KLGTFSWMJ3CKBQE",
    artist: "dj-tea-money"
  },
  {
    name: "COUNTERCULTURE - HARDCORE JUNGLIST TEE",
    image: "/assets/shop/hardcore-junglist-tee.jpg",
    href: "https://counterculture-store.square.site/product/counterculture-hardcore-junglist-tee/27"
  },
  {
    name: "COUNTERCULTURE - FUCKING BLUDCLART JUNGLE TEKNO! TEE",
    image: "/assets/shop/bludclart-jungle-tekno-tee.jpg",
    href: "https://counterculture-store.square.site/product/counterculture-fucking-bludclart-jungle-tekno-tee/30"
  },
  {
    name: "COUNTERCULTURE - SPRING SESSION TEE",
    image: "/assets/spring-session-2026.png",
    href: "https://counterculture-store.square.site/product/counterculture-spring-session-tee/OAY6RCTYVQJL772A4F6GWJF6"
  },
  {
    name: "MC MANAKI - TEE",
    image: "/assets/shop/mc-manaki-tee.jpg",
    href: "https://counterculture-store.square.site/product/mc-manaki-tee/XC2EEC5HIAMIVRHHYV4PJTSR",
    artist: "mc-manaki"
  },
  {
    name: "MC WASP - TEE",
    image: "/assets/shop/mc-wasp-tee.jpg",
    href: "https://counterculture-store.square.site/product/mc-wasp-tee/DETWJA3CT77JCZEIURT753GP",
    artist: "mc-wasp"
  },
  {
    name: "DJ AGEUSIC - TEE",
    image: "/assets/shop/ageusic-tee.jpg",
    href: "https://counterculture-store.square.site/product/dj-ageusic-tee/KC3AXTKXMUPTIO666RULKVM5",
    artist: "ageusic"
  },
  {
    name: "DJ HIJACK - TEE",
    image: "/assets/shop/dj-hijack-tee.jpg",
    href: "https://counterculture-store.square.site/product/dj-hijack-tee/MBGVGUUILJL3C6LXZTB2SOPV",
    artist: "dj-hijack"
  },
  {
    name: "DJ SPINFX - JUMP UP JUNGLIST TEE",
    image: "/assets/shop/jump-up-junglist-tee.jpg",
    href: "https://counterculture-store.square.site/product/dj-spinfx-jump-up-junglist-tee/20",
    artist: "dj-spinfx"
  },
  {
    name: "JUNGLE TING - TEE",
    image: "/assets/shop/jungle-ting-tee.jpg",
    href: "https://counterculture-store.square.site/product/jungle-ting-tee/12"
  },
  {
    name: "JUNGLE MANIA - MASH DEM DOWN TEE",
    image: "/assets/shop/jungle-mania-tee.jpg",
    href: "https://counterculture-store.square.site/product/jungle-mania-mash-dem-down-tee/32"
  },
  {
    name: "COUNTERCULTURE - HIFI TEE",
    image: "/assets/shop/counterculture-hifi-tee.jpg",
    href: "https://counterculture-store.square.site/product/counterculture-hifi-tee/31"
  },
  {
    name: "GUTTERHYPE - CAMO TEE",
    image: "/assets/shop/gutterhype-camo-tee.jpg",
    href: "https://counterculture-store.square.site/product/gutterhype-camo-tee/39",
    artist: "gutterhype"
  }
];
