// First list of studios, from the research doc "Prospección de estudios en
// EE.UU. y Europa" (checked on 2026-12-17). Loaded from /admin/studios.

export type StudioSeed = {
  name: string;
  location: string;
  language: "es" | "en";
  priority: number;
  services: string;
  whatTheyDo: string;
  offerNote: string;
  contact: string;
};

export const STUDIO_SEED: StudioSeed[] = [
  { name: "Tovin Design", location: "Nueva York (Nyack), EE.UU.", language: "en", priority: 1, services: "A", whatTheyDo: "Diseñan y licencian muebles e iluminación para retailers: Crate & Barrel, Restoration Hardware, Land of Nod.", offerNote: "Renders para presentar propuestas de licencia a los retailers, más modelado.", contact: "info@tovindesign.com" },
  { name: "Skrivo", location: "Trieste / Milán, Italia", language: "en", priority: 1, services: "A + B", whatTheyDo: "Consultora de diseño de muebles e iluminación para Miniforms, Bolia, Sancal, Bontempi, La Cividina.", offerNote: "Renders de conceptos para mostrar a fabricantes y modelado de las piezas.", contact: "info@skrivo.com" },
  { name: "Yonoh", location: "Valencia, España", language: "es", priority: 1, services: "A + B", whatTheyDo: "Producto, muebles e iluminación para Sancal, Fiam, Stylex, Landscape Forms.", offerNote: "Renders de presentación y modelado.", contact: "info@yonoh.es" },
  { name: "Slate Design", location: "Evanston (Chicago), EE.UU.", language: "en", priority: 1, services: "A + B", whatTheyDo: "Muebles y producto para el hogar: estanterías, escritorios, mesas, camas, sillas, sofás, lámparas.", offerNote: "Renders de propuestas y de catálogo.", contact: "info@slatedesign.com" },
  { name: "Studio Gorm", location: "Eugene (Oregón), EE.UU.", language: "en", priority: 1, services: "A + C", whatTheyDo: "Muebles y objetos, con proyectos para MEMO, EQ3 y HBF.", offerNote: "Renders de presentación y modelado como apoyo.", contact: "mail@studiogorm.com" },
  { name: "Alfred van Elk", location: "Leidschendam, Países Bajos", language: "en", priority: 1, services: "C + D", whatTheyDo: "Estudio personal de producto y muebles (Philips, Auping, Heineken). Trabaja con expertos de su red.", offerNote: "Modelado 3D, renders y apoyo en diseño como parte de su red.", contact: "info@alfredvanelk.com" },
  { name: "Entrive Studio", location: "Ámsterdam, Países Bajos", language: "en", priority: 1, services: "C", whatTheyDo: "Estudio de una persona (Gabi Potsa) que desarrolla producto para startups. Ofrece CAD y renders.", offerNote: "Renders y modelado orgánico para que ella los entregue con su nombre.", contact: "gabi@entrive.studio" },
  { name: "Danthree Studio", location: "Europa (sede a confirmar)", language: "en", priority: 2, services: "C", whatTheyDo: "CGI y animación para la industria del mueble y el hogar. Buscan artistas CGI de muebles, modalidad híbrida.", offerNote: "Modelado y texturizado de muebles como externo. Preguntar si trabajan con freelancers remotos.", contact: "info@danthree.com" },
  { name: "Prowl Studio", location: "San Francisco, EE.UU.", language: "en", priority: 3, services: "C + D", whatTheyDo: "Diseño industrial: iluminación para Gantri, una silla apilable, interiores de un RV.", offerNote: "Modelado y renders de producto.", contact: "hello@prowlstud.io" },
  { name: "Medium Small", location: "San Francisco, EE.UU.", language: "en", priority: 3, services: "B", whatTheyDo: "Sillas, mesas e iluminación en madera, metal y vidrio.", offerNote: "Renders de catálogo y variantes.", contact: "medium-small.com" },
  { name: "Kate Greenberg", location: "San Francisco, EE.UU.", language: "en", priority: 3, services: "B + C", whatTheyDo: "Diseñadora industrial de muebles en aluminio, acero, vidrio y madera.", offerNote: "", contact: "kategreenberg.studio" },
  { name: "Noam Atelier", location: "Chicago, EE.UU.", language: "en", priority: 3, services: "B", whatTheyDo: "Muebles e iluminación a medida en madera maciza.", offerNote: "Renders para mostrar piezas a medida antes de fabricarlas.", contact: "info@noamatelier.com" },
  { name: "Arcana", location: "Brooklyn, EE.UU.", language: "en", priority: 3, services: "B", whatTheyDo: "Muebles e iluminación a medida, dos socios.", offerNote: "", contact: "info@arcana.work" },
  { name: "Jordi Pla Studio", location: "Sant Cugat, Barcelona, España", language: "es", priority: 3, services: "A + B", whatTheyDo: "Muebles, iluminación y packaging de lujo.", offerNote: "", contact: "info@jplastudio.com" },
  { name: "Sotano Studio", location: "Barcelona, España", language: "es", priority: 3, services: "A + B", whatTheyDo: "Packaging de perfumería y cosmética, muebles de exterior e iluminación.", offerNote: "Renders de producto y packaging.", contact: "sotanostudio.com" },
  { name: "Muka Design Lab", location: "Bilbao, España", language: "es", priority: 3, services: "A + C", whatTheyDo: "Muebles, producto de consumo y electrodomésticos.", offerNote: "", contact: "muka@mukalab.com" },
];
