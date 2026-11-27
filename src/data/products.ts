import type {
  BakeryProduct,
  OvenBatchItem,
  ProductCategory,
} from '../types/bakery';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'All',
  'Artisan Breads',
  'Croissants & Pastries',
  'Custom Cakes',
  'Cookies & Desserts',
];

export const DAILY_OVEN_SCHEDULE: OvenBatchItem[] = [
  {
    time: '7:00 AM',
    title: 'Croissants & Brioche',
    detail: 'Cultured butter croissants, pain au chocolat & cinnamon knots',
  },
  {
    time: '8:30 AM',
    title: 'Country Sourdough',
    detail: 'Stone-deck heritage boules & rustic hearth loaves',
  },
  {
    time: '11:00 AM',
    title: 'Tarts & Mille-Feuille',
    detail: 'Poached pear frangipane tarts & vanilla diplomat pastries',
  },
  {
    time: '2:00 PM',
    title: 'Warm Counter Cookies',
    detail: 'Brown-butter dark chocolate chunk & dark rye sea-salt cookies',
  },
];

export const BAKERY_PRODUCTS: BakeryProduct[] = [
  {
    id: 'country-sourdough-boule',
    name: 'Heritage Country Sourdough',
    category: 'Artisan Breads',
    price: 9.5,
    unit: '850g loaf',
    description:
      'Slow-fermented 36 hours with organic stoneground wheat and rye for a blistered caramel crust and open, tender crumb.',
    tastingNotes:
      'Gentle yogurt tang, toasted cereal aroma, and a crisp caramelized crust ideal with cultured butter.',
    ovenTime: '8:30 AM',
    allergens: 'Wheat',
    nutFree: true,
    isSignature: true,
    image: '/src/assets/images/card_artisan_breads_1795693780742.jpg',
    imageAlt:
      'Sliced heritage country sourdough loaf on an oak board showing open crumb and golden crust',
    featuredNote: 'Morning Bake · 8:30 AM',
  },
  {
    id: 'seeded-levain-miche',
    name: 'Rustic Hearth Boule',
    category: 'Artisan Breads',
    price: 10.5,
    unit: '900g loaf',
    description:
      'Hearty naturally leavened hearth bread baked directly on stone with deeply roasted wheat character and crisp ear.',
    tastingNotes:
      'Deeply nutty stoneground wheat finish with a custardy, long-keeping interior crumb.',
    ovenTime: '8:30 AM',
    allergens: 'Wheat',
    nutFree: true,
    image: '/src/assets/images/hero_sourdough_loaf_1795693779699.jpg',
    imageAlt:
      'Whole crusty golden hearth sourdough boule dusted with flour on unbleached linen',
    featuredNote: 'Stone-Deck Baked',
  },
  {
    id: 'cultured-butter-croissant',
    name: 'Classic Cultured Butter Croissant',
    category: 'Croissants & Pastries',
    price: 4.75,
    unit: 'Single pastry',
    description:
      'Twenty-seven delicate laminated layers crafted with European-style cultured butter, baked to a shattering golden flake.',
    tastingNotes:
      'Rich sweet-cream butter aroma, lacy honeycomb crumb, and crisp amber shell.',
    ovenTime: '7:00 AM',
    allergens: 'Wheat, Dairy, Eggs',
    nutFree: true,
    isSignature: true,
    image: '/src/assets/images/hero_croissant_plate_1795693779083.jpg',
    imageAlt:
      'Golden flaky butter croissant served on a matte cream ceramic plate with morning light',
    featuredNote: 'House Signature',
  },
  {
    id: 'cardamom-cinnamon-knot',
    name: 'Caramelized Cinnamon & Cardamom Swirl',
    category: 'Croissants & Pastries',
    price: 5.25,
    unit: 'Single swirl',
    description:
      'Enriched brioche dough layered with freshly ground green cardamom, Ceylon cinnamon, and warm brown sugar glaze.',
    tastingNotes:
      'Fragrant crushed green cardamom balanced by warm muscovado sugar and tender pulled brioche.',
    ovenTime: '7:00 AM',
    allergens: 'Wheat, Dairy, Eggs',
    nutFree: true,
    isSignature: true,
    image: '/src/assets/images/gallery_cinnamon_swirls_1795693866858.jpg',
    imageAlt:
      'Warm freshly baked cardamom and cinnamon brioche knots nestled in a rustic stoneware dish',
    featuredNote: 'Warm at 7:00 AM',
  },
  {
    id: 'patisserie-morning-box',
    name: 'Morning Viennoiserie Trio',
    category: 'Croissants & Pastries',
    price: 14.5,
    unit: 'Box of 3',
    description:
      'An assortment of pain au chocolat, twice-baked toasted almond croissant, and seasonal orchard apricot danish.',
    tastingNotes:
      'A curated tasting spanning dark 70% batons, toasted almond frangipane, and bright orchard fruit.',
    ovenTime: '7:30 AM',
    allergens: 'Wheat, Dairy, Eggs, Tree Nuts',
    nutFree: false,
    image: '/src/assets/images/card_sweet_pastries_1795693780909.jpg',
    imageAlt:
      'Pain au chocolat, almond croissant, and apricot danish plated on an ivory ceramic platter',
    featuredNote: 'Gift Ready',
  },
  {
    id: 'honeycomb-croissant-six',
    name: 'Golden Croissant Tasting Box',
    category: 'Croissants & Pastries',
    price: 26.0,
    unit: 'Box of 6',
    description:
      'Six freshly baked cultured butter croissants packed in unbleached parchment for weekend tables and office mornings.',
    tastingNotes:
      'Six morning croissants boxed warm for sharing alongside pour-over coffee or espresso.',
    ovenTime: '7:00 AM',
    allergens: 'Wheat, Dairy, Eggs',
    nutFree: true,
    image: '/src/assets/images/gallery_golden_croissants_1795693783951.jpg',
    imageAlt:
      'Three freshly baked golden croissants arranged on parchment over a warm stone tray',
    featuredNote: 'Weekend Favorite',
  },
  {
    id: 'raspberry-meringue-cake',
    name: 'Vanilla Bean & Raspberry Celebration Cake',
    category: 'Custom Cakes',
    price: 68.0,
    unit: '6-inch (serves 8–10)',
    description:
      'Tender almond sponge layered with tart raspberry compote, silky Swiss meringue buttercream, and fresh garden berries.',
    tastingNotes:
      'Bright crushed raspberry acidity layered against feather-light Madagascar vanilla Swiss meringue.',
    ovenTime: '48h Pre-Order',
    allergens: 'Wheat, Dairy, Eggs, Almonds',
    nutFree: false,
    isSignature: true,
    image: '/src/assets/images/card_custom_cakes_1795693782081.jpg',
    imageAlt:
      'Ivory Swiss meringue buttercream celebration cake topped with fresh raspberries and rosemary',
    featuredNote: '48h Notice',
  },
  {
    id: 'tiered-berry-chantilly',
    name: 'Bespoke Fig & Berry Chantilly Tier',
    category: 'Custom Cakes',
    price: 165.0,
    unit: 'Custom multi-tier',
    description:
      'Airy Madagascar vanilla sponge dressed in softly whipped Chantilly cream, seasonal figs, blackberries, and herbs.',
    tastingNotes:
      'Delicate honeyed sponge and lightly sweetened Chantilly finished with seasonal orchard figs.',
    ovenTime: '72h Pre-Order',
    allergens: 'Wheat, Dairy, Eggs',
    nutFree: true,
    image: '/src/assets/images/gallery_berry_cake_1795693784710.jpg',
    imageAlt:
      'Three-tier artisan sponge cake with Chantilly cream, fresh figs, blackberries, and raspberries',
    featuredNote: 'Made to Order',
  },
  {
    id: 'almond-olive-oil-cake',
    name: 'Powdered Almond & Olive Oil Tea Cake',
    category: 'Custom Cakes',
    price: 38.0,
    unit: '8-inch whole cake',
    description:
      'Fragrant single-estate olive oil and toasted almond flour cake finished with a snow-like dusting of confectioners sugar.',
    tastingNotes:
      'Tender, citrus-scented crumb with floral olive oil richness—exceptional with afternoon tea.',
    ovenTime: '9:00 AM',
    allergens: 'Wheat, Eggs, Almonds',
    nutFree: false,
    image: '/src/assets/images/visit_powdered_cake_1795693782951.jpg',
    imageAlt:
      'Overhead view of a golden almond olive-oil tea cake dusted with powdered sugar on ceramic plate',
    featuredNote: 'Same-Day Available',
  },
  {
    id: 'brown-butter-cookie-assortment',
    name: 'Brown-Butter Chunk & Sea-Salt Sablé Box',
    category: 'Cookies & Desserts',
    price: 18.0,
    unit: 'Box of 8',
    description:
      'Four deeply caramelized dark chocolate chunk cookies paired with four crisp vanilla bean flaky sea-salt sablés.',
    tastingNotes:
      'Toasted hazelnut-scented browned butter, bittersweet chocolate pools, and Maldon sea salt.',
    ovenTime: '2:00 PM',
    allergens: 'Wheat, Dairy, Eggs',
    nutFree: true,
    image: '/src/assets/images/visit_artisan_cookies_1795693782561.jpg',
    imageAlt:
      'Stacked brown-butter dark chocolate chunk cookies and sea-salt sablés on travertine stone',
    featuredNote: 'Small Batch',
  },
  {
    id: 'vanilla-mille-feuille',
    name: 'Caramelized Vanilla Mille-Feuille',
    category: 'Cookies & Desserts',
    price: 8.5,
    unit: 'Individual slice',
    description:
      'Crisp caramelized puff pastry sheets layered to order with rich Madagascar vanilla bean diplomat cream.',
    tastingNotes:
      'Shattering caramelized inverted puff pastry balanced by cool, velvety vanilla bean pastry cream.',
    ovenTime: '11:00 AM',
    allergens: 'Wheat, Dairy, Eggs',
    nutFree: true,
    isSignature: true,
    image: '/src/assets/images/gallery_cream_pastry_1795693807762.jpg',
    imageAlt:
      'Layered French vanilla mille-feuille pastry dusted with powdered sugar on speckled ceramic plate',
    featuredNote: 'Patisserie Counter',
  },
  {
    id: 'poached-pear-frangipane-tart',
    name: 'Poached Pear & Hazelnut Frangipane Tart',
    category: 'Cookies & Desserts',
    price: 34.0,
    unit: '9-inch whole tart',
    description:
      'Fluted all-butter pâte sucrée filled with roasted Piedmont hazelnut frangipane and wine-poached orchard pears.',
    tastingNotes:
      'Silky spiced pear slices nestled into warm, fragrant roasted hazelnut almond cream.',
    ovenTime: '11:00 AM',
    allergens: 'Wheat, Dairy, Eggs, Hazelnuts',
    nutFree: false,
    image: '/src/assets/images/gallery_seasonal_tart_1795693807282.jpg',
    imageAlt:
      'Poached pear and roasted hazelnut frangipane tart in golden fluted crust on ivory ceramic dish',
    featuredNote: 'Seasonal Feature',
  },
  {
    id: 'dark-rye-cookie-biscotti-plate',
    name: 'Dark Chocolate Rye & Hazelnut Biscotti Set',
    category: 'Cookies & Desserts',
    price: 16.0,
    unit: '8 pieces',
    description:
      'Intensely cocoa-rich rye flour cookies topped with flaky sea salt alongside twice-baked toasted hazelnut biscotti.',
    tastingNotes:
      'Fudge-centered dark cocoa rye paired with crisp, espresso-ready toasted hazelnut biscotti.',
    ovenTime: '2:00 PM',
    allergens: 'Wheat, Rye, Dairy, Eggs, Hazelnuts',
    nutFree: false,
    image: '/src/assets/images/gallery_chocolate_cookies_1795693785955.jpg',
    imageAlt:
      'Dark chocolate rye cookies and hazelnut biscotti plated beside a ceramic coffee mug',
    featuredNote: 'Espresso Pairing',
  },
  {
    id: 'rosemary-sea-salt-focaccia',
    name: 'Rosemary & Sea-Salt Olive Oil Focaccia',
    category: 'Artisan Breads',
    price: 8.5,
    unit: 'Half slab (550g)',
    description:
      'Dimpled 24-hour cold-fermented Italian focaccia infused with extra-virgin olive oil, fresh rosemary needles, and flaky Maldon salt.',
    tastingNotes:
      'Crisp golden olive-oil underside with an airy, aromatic crumb speckled with roasted rosemary.',
    ovenTime: '9:00 AM',
    allergens: 'Wheat',
    nutFree: true,
    isSignature: true,
    image: '/src/assets/images/product_rosemary_focaccia_1795695782480.jpg',
    imageAlt:
      'Golden dimpled rosemary and flaky sea-salt focaccia sliced into squares on an oak board',
    featuredNote: 'Morning Bake · 9:00 AM',
  },
  {
    id: 'french-tradition-baguettes',
    name: 'French Crusty Tradition Baguettes',
    category: 'Artisan Breads',
    price: 8.0,
    unit: 'Twin pack (2 loaves)',
    description:
      'Long-fermented French T65 flour baguettes baked on stone for a crackling mahogany crust and creamy, honeycombed interior.',
    tastingNotes:
      'Delicate toasted wheat sweetness and light open crumb crafted for cultured butter or cheese boards.',
    ovenTime: '8:30 AM',
    allergens: 'Wheat',
    nutFree: true,
    image: '/src/assets/images/product_french_baguettes_1795695783060.jpg',
    imageAlt:
      'Two crusty golden French tradition baguettes resting on unbleached linen beside a dish of butter',
    featuredNote: 'Stone-Deck Baked',
  },
  {
    id: 'valrhona-pain-au-chocolat',
    name: 'Valrhona 70% Pain au Chocolat',
    category: 'Croissants & Pastries',
    price: 5.25,
    unit: 'Single pastry',
    description:
      'Crisp, flaky laminated butter pastry wrapped around twin batons of dark 70% Valrhona chocolate, baked golden every morning.',
    tastingNotes:
      'Shattering caramelized butter layers giving way to silky, bittersweet dark cocoa warmth.',
    ovenTime: '7:00 AM',
    allergens: 'Wheat, Dairy, Eggs',
    nutFree: true,
    isSignature: true,
    image: '/src/assets/images/product_pain_au_chocolat_1795695783659.jpg',
    imageAlt:
      'Flaky golden pain au chocolat on a cream ceramic plate revealing crisp honeycomb layers and dark chocolate',
    featuredNote: 'Morning Favorite',
  },
  {
    id: 'pistachio-raspberry-danish',
    name: 'Sicilian Pistachio & Raspberry Crown',
    category: 'Croissants & Pastries',
    price: 6.0,
    unit: 'Single pastry',
    description:
      'Square laminated brioche feuilletée filled with roasted Sicilian pistachio diplomat cream, crushed nuts, and fresh red raspberries.',
    tastingNotes:
      'Savory-sweet toasted pistachio crème balanced by tart, bright garden raspberries and crisp pastry.',
    ovenTime: '7:30 AM',
    allergens: 'Wheat, Dairy, Eggs, Pistachios',
    nutFree: false,
    isSignature: true,
    image: '/src/assets/images/product_pistachio_danish_1795695782207.jpg',
    imageAlt:
      'Flaky pistachio cream danish topped with crushed green pistachios and fresh raspberries on ceramic plate',
    featuredNote: 'Chef Special',
  },
  {
    id: 'dark-chocolate-hazelnut-torte',
    name: 'Dark Chocolate & Hazelnut Praline Torte',
    category: 'Custom Cakes',
    price: 74.0,
    unit: '7-inch (serves 10–12)',
    description:
      'Velvety cocoa sponge layered with crunchy Piedmont hazelnut praline feuilletine, dark chocolate ganache glaze, and toasted nuts.',
    tastingNotes:
      'Deep roasted hazelnut crunch wrapped in bittersweet 66% dark chocolate silk.',
    ovenTime: '48h Pre-Order',
    allergens: 'Wheat, Dairy, Eggs, Hazelnuts',
    nutFree: false,
    image: '/src/assets/images/product_chocolate_torte_1795695783150.jpg',
    imageAlt:
      'Dark chocolate and roasted hazelnut praline cake with glossy ganache glaze on a stoneware pedestal',
    featuredNote: '48h Notice',
  },
  {
    id: 'meyer-lemon-meringue-tartlets',
    name: 'Meyer Lemon & Torched Meringue Tartlets',
    category: 'Cookies & Desserts',
    price: 15.0,
    unit: 'Box of 2',
    description:
      'Crisp all-butter sweet pastry shells filled with tangy Meyer lemon curd and finished with lightly torched peaks of Swiss meringue.',
    tastingNotes:
      'Zesty floral citrus curd balanced by marshmallow-soft, delicately caramelized toasted meringue.',
    ovenTime: '11:00 AM',
    allergens: 'Wheat, Dairy, Eggs',
    nutFree: true,
    image: '/src/assets/images/product_lemon_tartlets_1795695783691.jpg',
    imageAlt:
      'Two artisanal Meyer lemon curd tartlets crowned with swirled toasted meringue on a cream stoneware plate',
    featuredNote: 'Patisserie Counter',
  },
];
