// "Clientes potenciales": emerging product brands (US/Europe, Instagram
// 10k-50k followers, still to confirm) found on 2026-12-23. Categories and
// contacts from the research thread; the first message of each one is the
// draft Bauti reviews in the doc "Mensajes para las marcas"
// (https://claude.ai/artifact/8ZQnUQ8VoSzMqSKLePne63). Nothing is sent on
// its own: he plans to write to them on Monday 4 January.

export const BRAND_CATEGORIES = [
  "Iluminación",
  "Mobiliario",
  "Mesa y cocina",
  "Decoración y objetos",
  "Deportes",
  "Tecnología",
  "Movilidad",
] as const;

export type PotentialBrand = {
  name: string;
  category: (typeof BRAND_CATEGORIES)[number];
  instagram: string;
  website: string;
  location: string;
  language: "es" | "en";
  contact: string; // email, or the Instagram link when there is none
  whatTheyDo: string;
  offerNote: string;
  services: string; // A-D codes used by the CRM
  subject: string;
  body: string;
  followers?: string; // note for the card when it differs from "sin confirmar"
};

const SIGN_EN = "Best regards,\nBautista de la Torre";
const WEB_EN = "You can see my work here: https://bautidelatorre.vercel.app";
const TEST_EN = "If it sounds useful, I’d be happy to do a short test piece so you can see how I work.";

export const POTENTIAL_BRANDS: PotentialBrand[] = [
  {
    name: "houseof",
    category: "Iluminación",
    instagram: "https://www.instagram.com/houseofdotcom/",
    website: "https://www.houseof.com/",
    location: "Reino Unido",
    language: "en",
    contact: "partners@houseof.com",
    whatTheyDo: "Lámparas diseñadas por ellos y fabricadas afuera, con lanzamientos frecuentes.",
    offerNote: "Planos CAD para fábrica y renders de catálogo.",
    services: "A,B",
    subject: "3D modelling, renders & CAD for new houseof lights",
    body: `Hi houseof team,

I’m Bautista de la Torre, an industrial designer based in Córdoba, Argentina, specialised in furniture and product.

I saw that you design all your lighting in house and have it made abroad. I can support your team on new collections with 3D models, CAD drawings ready for the factory, and photoreal renders in different finishes and room settings, so you can prepare a launch before the first samples arrive.

${WEB_EN}

If this isn’t the right address, I’d be grateful if you could pass it on to your design team. I’d be happy to do a short test piece so you can see how I work.

${SIGN_EN}`,
  },
  {
    name: "Gofi",
    category: "Iluminación",
    instagram: "https://www.instagram.com/gofi.es/",
    website: "https://gofi.es/es/",
    location: "Barcelona, España",
    language: "es",
    contact: "info@gofi.es",
    whatTheyDo: "Lámparas y muebles hechos en España, con muchas versiones por modelo.",
    offerNote: "Renders de variantes de color.",
    services: "B",
    subject: "Modelado 3D y renders para Gofi",
    body: `Hola, equipo de Gofi:

Soy Bautista de la Torre, diseñador industrial de Córdoba, Argentina, especializado en mobiliario.

Vi las novedades de la colección, como la Fa en rojo y amarillo y la Pisco en sus distintos acabados. Puedo ayudarles a mostrar cada versión con renders fotorrealistas, solos o ambientados, sin tener que fotografiar cada una. Para las piezas nuevas, también hago modelado 3D y planos CAD para producción.

Pueden ver mi trabajo acá: https://bautidelatorre.vercel.app

Si les resulta útil, con gusto hago una pieza de prueba para que vean cómo trabajo.

Saludos,
Bautista de la Torre`,
  },
  {
    name: "Wooj",
    category: "Iluminación",
    instagram: "https://www.instagram.com/wooj.design/",
    website: "https://wooj.design/",
    location: "Brooklyn, EE.UU.",
    language: "en",
    contact: "henya@wooj.design",
    whatTheyDo: "Lámparas impresas en 3D en su propio taller.",
    offerNote: "Solo renders de campaña y catálogo: el modelado ya lo resuelven ellos.",
    services: "B",
    subject: "Photoreal renders for Wooj lamps",
    body: `Hi Henya,

I’m Bautista de la Torre, an industrial designer based in Córdoba, Argentina, specialised in furniture and product.

I really like the Wavy Lamp and how the light comes through the printed layers. You already have the 3D side covered in your studio, so I’d like to offer the next step: photoreal renders from your existing files, with each lamp switched on in different rooms and colours, for launches, product pages and social media.

${WEB_EN}

If it sounds useful, I’d be happy to do a short test render so you can see how I work.

${SIGN_EN}`,
  },
  {
    name: "Dimwit",
    category: "Iluminación",
    instagram: "https://www.instagram.com/dimwitworld",
    website: "https://dimwit.world/",
    location: "Portland, EE.UU.",
    language: "en",
    contact: "hello@dimwit.world",
    whatTheyDo: "Dimmers de latón macizo con perillas y placas intercambiables.",
    offerNote: "Renders de todas las combinaciones de color y modelado de nuevas perillas.",
    services: "B",
    subject: "Renders for every Dimwit knob and plate combination",
    body: `Hi Dimwit team,

I’m Bautista de la Torre, an industrial designer based in Córdoba, Argentina.

I love that you turned a dimmer switch into an object worth looking at. With interchangeable knobs and plates, the number of combinations grows fast, and photographing all of them is a lot of work. I can model the parts in 3D and render every combination, on its own or on a wall in a real-looking room. I can also help with 3D models and CAD drawings for new pieces, such as the 3-way version you have coming.

${WEB_EN}

${TEST_EN}

${SIGN_EN}`,
  },
  {
    name: "Mod Studios",
    category: "Mobiliario",
    instagram: "https://www.instagram.com/_modstudios",
    website: "https://modstudios.co/",
    location: "Alemania",
    language: "en",
    contact: "info@modstudios.co",
    whatTheyDo: "Bandeja de aluminio anodizado; preparan 4 objetos más y una línea de muebles modulares en prototipo final.",
    offerNote: "Planos CAD y renders de lanzamiento de la línea modular.",
    services: "A,B",
    subject: "3D modelling, renders & CAD for your modular line",
    body: `Hi Mod Studios team,

I’m Bautista de la Torre, an industrial designer based in Córdoba, Argentina, specialised in furniture.

I came across the Essentials Tray and read that your modular furniture line is at its final prototype stage. I can help you get it ready for launch: 3D models of each module, CAD drawings for production, and photoreal renders of the different configurations and anodized colours before you have stock to photograph.

${WEB_EN}

${TEST_EN}

${SIGN_EN}`,
  },
  {
    name: "RAD Furniture",
    category: "Mobiliario",
    instagram: "https://www.instagram.com/radfurniture",
    website: "https://radfurniture.com/",
    location: "Los Ángeles, EE.UU.",
    language: "en",
    contact: "hi@radfurniture.com",
    whatTheyDo: "Mesas, sillas y bancos de acero para interior y exterior (desde 2010, la menos emergente).",
    offerNote: "Renders de ambiente y modelos 3D para que los usen arquitectos.",
    services: "B",
    subject: "3D models & renders for RAD Furniture",
    body: `Hi RAD team,

I’m Bautista de la Torre, an industrial designer based in Córdoba, Argentina, specialised in furniture.

I like how your steel tables and seating work both indoors and outdoors. For your commercial clients, I can prepare 3D models of your pieces and photoreal renders in the setting of each project, in any of your colours. I can also support new designs with 3D modelling and CAD drawings for your shop.

${WEB_EN}

If this isn’t the right address, I’d be grateful if you could pass it on. I’d be happy to do a short test piece so you can see how I work.

${SIGN_EN}`,
  },
  {
    name: "Forks Plus",
    category: "Mesa y cocina",
    instagram: "https://www.instagram.com/forks_plus",
    website: "https://forks.plus/",
    location: "Brooklyn, EE.UU.",
    language: "en",
    contact: "https://www.instagram.com/forks_plus",
    whatTheyDo: "Cubiertos de acero con mangos de colores; evalúa cucharas de café y piezas de servir.",
    offerNote: "Modelado y planos de las piezas nuevas, renders por color. Sin mail: va por mensaje directo de Instagram.",
    services: "A,B",
    subject: "Instagram DM",
    body: "Hi Kelsey! I’m Bautista, an industrial designer from Argentina. I read your Figma interview and loved how you taught yourself to make flatware. You mentioned coffee spoons and serving utensils as possible next pieces. I can help with 3D models, CAD drawings for production and photoreal renders in every handle colour. My work: https://bautidelatorre.vercel.app. Happy to do a short test piece if it sounds useful!",
  },
  {
    name: "Second Helping",
    category: "Mesa y cocina",
    instagram: "https://www.instagram.com/secondhelpingco",
    website: "https://www.secondhelping.co.uk/",
    location: "Londres, Reino Unido",
    language: "en",
    contact: "support@secondhelping.co.uk",
    whatTheyDo: "Mantequeras pintadas a mano, una de ellas en preventa.",
    offerNote: "Renders para vender en preventa y modelado de piezas nuevas.",
    services: "A,B",
    subject: "3D modelling & renders for Second Helping",
    body: `Hi Matilda,

I’m Bautista de la Torre, an industrial designer based in Córdoba, Argentina.

The Big Butt Butter Dish made me smile, and I like how much character your pieces have. I saw that the Fancy Butter Dish is on pre-order. I can help you present new pieces before they are made, with 3D models and photoreal renders on a styled table, and prepare CAD drawings for whoever produces them.

${WEB_EN}

${TEST_EN}

${SIGN_EN}`,
  },
  {
    name: "pretti.cool",
    category: "Decoración y objetos",
    instagram: "https://www.instagram.com/pretti.cool",
    website: "https://www.pretti.cool/",
    location: "Houston, EE.UU.",
    language: "en",
    contact: "howdy@pretti.cool",
    whatTheyDo: "Objetos para el hogar hechos a pedido; toman proyectos a medida para hoteles y marcas.",
    offerNote: "Renders para aprobar piezas a medida y modelado para moldes.",
    services: "A,B",
    subject: "3D models & renders for your custom projects",
    body: `Hi pretti.cool team,

I’m Bautista de la Torre, an industrial designer based in Córdoba, Argentina.

I saw that you take on custom projects for hotels, restaurants and other brands. I can help you get those approved faster with photoreal renders of each piece in the client’s colours, before you make anything. I also do 3D modelling and CAD drawings that can be used to prepare moulds for new products.

${WEB_EN}

${TEST_EN}

${SIGN_EN}`,
  },
  {
    name: 'HEAD Snowboards',
    category: "Deportes",
    instagram: 'https://www.instagram.com/head_snowboards/',
    website: "https://www.head.com/",
    location: "Kennelbach, Austria (HEAD Sport)",
    language: "en",
    contact: 'https://www.instagram.com/head_snowboards/',
    whatTheyDo: 'Tablas, botas y fijaciones de snowboard (línea 26/27).',
    offerNote: 'Renders de tablas, botas y fijaciones, y despieces que muestren la construcción. Sin mail: va por mensaje directo de Instagram.',
    services: "B",
    subject: "Instagram DM",
    body: 'Hi HEAD Snowboards team! I’m Bautista, an industrial designer from Argentina. I saw the PSI Triple BOA boot in the 26/27 line, and there is a lot going on in it that a photo can’t show. I make photoreal product renders and exploded views that explain how a product is built, plus 3D modelling and CAD drawings. My work: https://bautidelatorre.vercel.app. Could you point me to the person who handles product visuals?',
    followers: "Empresa grande (HEAD), no emergente: puede pasar los 50 mil seguidores.",
  },
  {
    name: 'HEAD Padel',
    category: "Deportes",
    instagram: 'https://www.instagram.com/head_padel/',
    website: "https://www.head.com/",
    location: "Kennelbach, Austria (HEAD Sport)",
    language: "en",
    contact: 'https://www.instagram.com/head_padel/',
    whatTheyDo: 'Palas de pádel; las Gravity y Speed 2027 estrenan marco sin tubular.',
    offerNote: 'Renders de palas y despieces del marco y la espuma. Sin mail: va por mensaje directo de Instagram.',
    services: "B",
    subject: "Instagram DM",
    body: 'Hi HEAD Padel team! I’m Bautista, an industrial designer from Argentina. The tubular-free frame on the new Gravity and Speed rackets is a great story to show from the inside. I make photoreal renders and exploded views of products, plus 3D modelling and CAD drawings. My work: https://bautidelatorre.vercel.app. Could you point me to the person who handles product visuals?',
    followers: "Empresa grande (HEAD), no emergente: puede pasar los 50 mil seguidores.",
  },
  {
    name: 'HEAD Pickleball',
    category: "Deportes",
    instagram: 'https://www.instagram.com/head_pickleball/',
    website: "https://www.head.com/",
    location: "Kennelbach, Austria (HEAD Sport)",
    language: "en",
    contact: 'https://www.instagram.com/head_pickleball/',
    whatTheyDo: 'Paletas de pickleball en varios modelos y colores.',
    offerNote: 'Renders de paletas en todos los colores para lanzamientos y tienda. Sin mail: va por mensaje directo de Instagram.',
    services: "B",
    subject: "Instagram DM",
    body: 'Hi HEAD Pickleball team! I’m Bautista, an industrial designer from Argentina. I make photoreal product renders for launches and online stores: every paddle and colour in the same light and angle, plus close-ups of the face and core, without a new photo shoot. I also do 3D modelling and CAD drawings. My work: https://bautidelatorre.vercel.app. Could you point me to the person who handles product visuals?',
    followers: "Empresa grande (HEAD), no emergente: puede pasar los 50 mil seguidores.",
  },
  {
    name: 'HEAD Ski',
    category: "Deportes",
    instagram: 'https://www.instagram.com/head_ski/',
    website: "https://www.head.com/",
    location: "Kennelbach, Austria (HEAD Sport)",
    language: "en",
    contact: 'https://www.instagram.com/head_ski/',
    whatTheyDo: 'Esquís, fijaciones y tecnología de esquí.',
    offerNote: 'Renders de esquís y fijaciones, y visuales de tecnología (capas del esquí). Sin mail: va por mensaje directo de Instagram.',
    services: "B",
    subject: "Instagram DM",
    body: 'Hi HEAD Ski team! I’m Bautista, an industrial designer from Argentina. Most of what makes a ski special is hidden between its layers, and that is what I like to show: photoreal renders and exploded views that explain the construction, plus 3D modelling and CAD drawings. My work: https://bautidelatorre.vercel.app. Could you point me to the person who handles product visuals?',
    followers: "Empresa grande (HEAD), no emergente: puede pasar los 50 mil seguidores.",
  },
  {
    name: "Beeline",
    category: "Tecnología",
    instagram: "https://www.instagram.com/ridebeeline/",
    website: "https://beeline.co/",
    location: "Reino Unido",
    language: "en",
    contact: "press@beeline.co",
    whatTheyDo: "Navegadores compactos para bici y moto (Moto II) con ediciones especiales.",
    offerNote: "Renders y vistas explotadas de cada edición; modelado y CAD de soportes y accesorios. Mail de prensa y colaboraciones.",
    services: "A,B",
    subject: "Renders & exploded views for Beeline devices",
    body: `Hi Beeline team,

I’m Bautista de la Torre, an industrial designer based in Córdoba, Argentina.

I saw the Anniversary and Classic editions of the Moto II, and I like how much you can say with such a small object. I can help you present each edition with photoreal renders and exploded views, and support new mounts and accessories with 3D modelling and CAD drawings for production.

${WEB_EN}

If this isn’t the right address, I’d be grateful if you could pass it on to your product team. I’d be happy to do a short test piece so you can see how I work.

${SIGN_EN}`,
    followers: "Unos 30,7 mil seguidores (estimado de Brandsearch).",
  },
  {
    name: "AURA Devices",
    category: "Tecnología",
    instagram: "https://www.instagram.com/auradevices/",
    website: "https://auradevices.io/",
    location: "EE.UU. (a confirmar)",
    language: "en",
    contact: "hello@auradevices.io",
    whatTheyDo: "Correas inteligentes para Apple Watch con sensores (AURA Strap 2).",
    offerNote: "Vistas explotadas que muestren los sensores, renders en cada color, modelado y CAD de accesorios.",
    services: "A,B",
    subject: "Exploded views & renders for AURA Strap",
    body: `Hi AURA team,

I’m Bautista de la Torre, an industrial designer based in Córdoba, Argentina.

The AURA Strap 2 fits a lot of technology into something that looks like a regular watch strap, and that is hard to show in a photo. I can help with exploded views that reveal the sensors, photoreal renders in every colour, and 3D modelling and CAD drawings for new accessories.

${WEB_EN}

${TEST_EN}

${SIGN_EN}`,
    followers: "Unos 23,8 mil seguidores (estimado de Brandsearch).",
  },
  {
    name: "LEKKER Bikes",
    category: "Movilidad",
    instagram: "https://www.instagram.com/lekkerbikes/",
    website: "https://lekkerbikes.com/",
    location: "Países Bajos",
    language: "en",
    contact: "info.eu@lekkerbikes.com",
    whatTheyDo: "Bicicletas urbanas y eléctricas de diseño (Amsterdam, Jordaan).",
    offerNote: "Renders de cada modelo y color, en estudio o en la calle; modelado y CAD de portaequipajes, soportes y accesorios.",
    services: "A,B",
    subject: "3D renders & CAD for LEKKER Bikes",
    body: `Hi LEKKER team,

I’m Bautista de la Torre, an industrial designer based in Córdoba, Argentina.

I like how clean the lines of the Amsterdam and Jordaan models are. I can help you show every model and colour with photoreal renders, in the studio or on the street, before the bikes are in stock. I also do 3D modelling and CAD drawings for production, for example for racks, mounts and other accessories.

${WEB_EN}

If it sounds useful, could you pass this on to your product or marketing team? I’d be happy to do a short test piece so you can see how I work.

${SIGN_EN}`,
    followers: "Unos 39,7 mil seguidores (estimado de Brandsearch).",
  },
  {
    name: "Modern Shelving",
    category: "Mobiliario",
    instagram: "https://www.instagram.com/modernshelving/",
    website: "https://modernshelving.com/",
    location: "EE.UU.",
    language: "en",
    contact: "support@modernshelving.com",
    whatTheyDo: "Sistemas de estanterías de aluminio a medida; diseñan una propuesta gratis para cada cliente.",
    offerNote: "Renders de la propuesta en la pared del cliente para ayudar a cerrar la venta; modelos 3D del sistema y CAD de componentes nuevos.",
    services: "A,B",
    subject: "Photoreal renders for your custom shelving designs",
    body: `Hi Modern Shelving team,

I’m Bautista de la Torre, an industrial designer based in Córdoba, Argentina, specialised in furniture.

I saw that you design each system from a photo of the customer’s wall. I can turn those designs into photoreal renders of the finished shelves in the customer’s own room, with the right aluminium finish, so it’s easier for them to say yes. I can also build clean 3D models of your system and CAD drawings for new components.

${WEB_EN}

If it sounds useful, could you pass this on to your design team? I’d be happy to do a short test piece so you can see how I work.

${SIGN_EN}`,
    followers: "Unos 46,7 mil seguidores (estimado de Brandsearch).",
  },
  {
    name: "The House Upstairs",
    category: "Mobiliario",
    instagram: "https://www.instagram.com/shopthehouseupstairs/",
    website: "https://thehouseupstairs.co.uk/",
    location: "Reino Unido",
    language: "en",
    contact: "hello@thehouseupstairs.co.uk",
    whatTheyDo: "Otomanas y tapizados que se hacen en cualquier tela.",
    offerNote: "Modelar cada forma y renderizarla en las telas que elijan, sola o ambientada.",
    services: "A,B",
    subject: "Renders of your ottomans in any fabric",
    body: `Hi The House Upstairs team,

I’m Bautista de la Torre, an industrial designer based in Córdoba, Argentina, specialised in furniture.

I love that customers can order your ottomans in any fabric, but it also means most combinations never get photographed. I can model each shape in 3D and render it in the fabrics you choose, on its own or in a styled room, so customers can see their piece before you make it.

${WEB_EN}

${TEST_EN}

${SIGN_EN}`,
    followers: "Unos 29,5 mil seguidores (estimado de Brandsearch).",
  },
  {
    name: "Bigscreen",
    category: "Tecnología",
    instagram: "https://www.instagram.com/bigscreenvr/",
    website: "https://bigscreenvr.com/",
    location: "Los Ángeles, EE.UU.",
    language: "en",
    contact: "press@bigscreenvr.com",
    whatTheyDo: "Visor de realidad virtual Beyond 2, de 107 g, con carcasa hecha a medida de cada rostro.",
    offerNote: "Heroshots del visor y despieces que muestren las ópticas y lo chico que es. Mail de prensa.",
    services: "A,B",
    subject: "Renders and exploded views for Beyond 2",
    body: `Hi Bigscreen team,

I’m Bautista de la Torre, an industrial designer based in Córdoba, Argentina.

Beyond 2 is a hard product to photograph: 107 grams and a shell fitted to each face are easier to grasp in a hero render and an exploded view of the optics. I can help you present it with photoreal renders and exploded views, and support mounts and accessories with 3D modelling and CAD drawings for production.

${WEB_EN}

If this isn’t the right address, I’d be grateful if you could pass it on to your product team. I’d be happy to do a short test piece so you can see how I work.

${SIGN_EN}`,
    followers: "Unos 12 mil seguidores (perfil de Instagram, 23/12).",
  },
  {
    name: "Dygma",
    category: "Tecnología",
    instagram: "https://www.instagram.com/dygmalab/",
    website: "https://dygma.com/",
    location: "España",
    language: "es",
    contact: "contact@dygma.com",
    whatTheyDo: "Teclados ergonómicos partidos (Raise 2 y Defy) con muchas variantes de color y de switch.",
    offerNote: "Heroshots por variante y renders de las piezas sueltas. Va en español.",
    services: "A,B",
    subject: "Renders y modelado 3D para Dygma",
    body: `¡Hola! Soy Bauti, diseñador de producto y 3D de Argentina. Me gusta mucho el Defy, sobre todo cómo se ven las piezas sueltas. Ayudo a marcas de producto con modelado 3D, renders fotorrealistas y planos CAD para producción: en su caso, un render por cada variante de color y de switch, sin tener que fotografiar cada combinación. Este es mi trabajo: https://bautidelatorre.vercel.app. ¿Les interesa que lo charlemos?`,
    followers: "Unos 16 mil seguidores (perfil de Instagram, 23/12).",
  },
  {
    name: "Mudita",
    category: "Tecnología",
    instagram: "https://www.instagram.com/wearemudita/",
    website: "https://mudita.com/",
    location: "Polonia",
    language: "en",
    contact: "pr@mudita.com",
    whatTheyDo: "Teléfonos y relojes minimalistas con pantalla e-ink.",
    offerNote: "Heroshots de producto y despieces que muestren la pantalla e-ink. Otro mail: hello@mudita.com.",
    services: "A,B",
    subject: "Product renders for Mudita devices",
    body: `Hi Mudita team,

I’m Bautista de la Torre, an industrial designer based in Córdoba, Argentina.

I like how quiet your phones and clocks look, and how much of the story the e-ink screen carries. I can help you present each device with photoreal renders and exploded views that show the screen and the build, and support new pieces with 3D modelling and CAD drawings for production.

${WEB_EN}

If this isn’t the right address, I’d be grateful if you could pass it on to your product team. I’d be happy to do a short test piece so you can see how I work.

${SIGN_EN}`,
    followers: "Unos 39 mil seguidores (perfil de Instagram, 23/12).",
  },
  {
    name: "Daylight",
    category: "Tecnología",
    instagram: "https://www.instagram.com/daylightco/",
    website: "https://daylightcomputer.com/",
    location: "EE.UU.",
    language: "en",
    contact: "press@daylightcomputer.com",
    whatTheyDo: "Tablet DC-1, con pantalla sin luz azul ni parpadeo.",
    offerNote: "Heroshots del equipo en escena y renders de accesorios. Otro mail: hello@daylightcomputer.com.",
    services: "A,B",
    subject: "Photoreal renders for the Daylight computer",
    body: `Hi Daylight team,

I’m Bautista de la Torre, an industrial designer based in Córdoba, Argentina.

A blue light free, flicker free screen is something people have to see to believe, and that is a lighting problem before it is a photo problem. I can help you present the computer with photoreal renders in context, plus renders and CAD drawings for cases, stands and accessories.

${WEB_EN}

If this isn’t the right address, I’d be grateful if you could pass it on to your product team. I’d be happy to do a short test piece so you can see how I work.

${SIGN_EN}`,
    followers: "Unos 40 mil seguidores (perfil de Instagram, 23/12).",
  },
  {
    name: "Vaonis",
    category: "Tecnología",
    instagram: "https://www.instagram.com/vaonis/",
    website: "https://vaonis.com/",
    location: "Sur de Francia",
    language: "en",
    contact: "https://www.instagram.com/vaonis/",
    whatTheyDo: "Telescopios inteligentes (Vespera y Hestia).",
    offerNote: "Heroshots del telescopio de noche y despieces de la óptica. Sin mail: va por mensaje directo de Instagram.",
    services: "A,B",
    subject: "Instagram DM",
    body: `Hi Vaonis team! I’m Bautista, an industrial designer from Argentina. Vespera and Hestia are beautiful objects, and your feed has to sell both the sky and the instrument. I can help with photoreal renders of each telescope at night, exploded views of the optics, and CAD drawings for accessories. My work: https://bautidelatorre.vercel.app. Happy to do a short test piece if it sounds useful!`,
    followers: "Unos 41 mil seguidores (perfil de Instagram, 23/12).",
  },
];

// Brands Bauti took off the list: removed from the CRM once if still uncontacted.
export const REMOVED_BRANDS = ["LucyBalu"];

export function brandDraft(name: string) {
  const b = POTENTIAL_BRANDS.find((x) => x.name === name);
  return b ? { subject: b.subject, body: b.body } : null;
}
