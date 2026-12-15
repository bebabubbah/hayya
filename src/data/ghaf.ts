// Ghaf Tree (حكاية غافة): the daily leaf stories and seeded community memories.
//
// Factual stories stick to well-documented facts (UNESCO lists, IUCN Red List, national symbols).
// Where a year or claim was not certain it has been left out rather than guessed.
// Community memories below are FICTIONAL demo content written for this prototype and are labelled as such.

export const GHAF_CATEGORIES = [
  "Emirati Heritage",
  "Traditional Food",
  "People and Community",
  "Nature and Wildlife",
  "Traditional Practices",
  "Emirati Places",
  "Sea and Fishing",
  "Desert Life",
  "Architecture",
  "Local Memories",
] as const;
export type GhafCategory = (typeof GHAF_CATEGORIES)[number];

export const CATEGORY_AR: Record<GhafCategory, string> = {
  "Emirati Heritage": "التراث الإماراتي",
  "Traditional Food": "الأكلات الشعبية",
  "People and Community": "الناس والمجتمع",
  "Nature and Wildlife": "الطبيعة والحياة البرية",
  "Traditional Practices": "الممارسات التقليدية",
  "Emirati Places": "أماكن إماراتية",
  "Sea and Fishing": "البحر والصيد",
  "Desert Life": "حياة الصحراء",
  Architecture: "العمارة",
  "Local Memories": "ذكريات محلية",
};

export type Verification = "Documented" | "Fictional demo";

export interface GhafStory {
  id: string;
  title: string;
  titleAr: string;
  category: GhafCategory;
  body: string[];
  bodyAr?: string;
  image: string;
  /** Honest note when the photo is illustrative rather than the exact subject. */
  imageNote?: string;
  location: string;
  importance: string;
  facts: string[];
  related: { places?: string[]; events?: string[] };
  verification: Verification;
  sources: string[];
}

const UNESCO_ICH = "UNESCO Intangible Cultural Heritage lists (ich.unesco.org)";
const UNESCO_WH = "UNESCO World Heritage List (whc.unesco.org)";
const IUCN = "IUCN Red List of Threatened Species (iucnredlist.org)";

export const ghafStories: GhafStory[] = [
  {
    id: "gs-ghaf",
    title: "The Ghaf: a tree that holds the desert together",
    titleAr: "الغافة: شجرة تمسك الصحراء",
    category: "Nature and Wildlife",
    body: [
      "The ghaf (Prosopis cineraria) is one of the few trees that stays green through an Emirati summer. Its roots reach far down to groundwater, so it can stand alone on a dune where little else grows.",
      "For generations its shade marked meeting places and resting points for people and camels, and its leaves and pods were browsed by livestock. Because it holds sand in place, it also helps slow the movement of dunes.",
    ],
    bodyAr: "الغافة شجرة تبقى خضراء طوال الصيف، وتمتد جذورها عميقاً حتى تصل إلى المياه الجوفية. كان ظلها مكاناً للقاء والاستراحة، وهي تساعد على تثبيت الرمال.",
    image: "/images/ghaf.jpg",
    location: "Across the UAE's inland desert, including Al Dhafra",
    importance: "The ghaf was named the national tree of the UAE in 2008 and is a symbol of stability and tolerance.",
    facts: [
      "Named the UAE's national tree in 2008.",
      "Its deep roots let it survive on groundwater during long dry periods.",
      "It was chosen as the symbol of the UAE's Year of Tolerance in 2019.",
    ],
    related: { places: ["p-moreeb", "p-sunset-ridge"] },
    verification: "Documented",
    sources: ["UAE national symbols (u.ae)", "Environment Agency – Abu Dhabi"],
  },
  {
    id: "gs-falconry",
    title: "Falconry, a living heritage",
    titleAr: "الصقارة: إرث حي",
    category: "Traditional Practices",
    body: [
      "Falconry once helped desert families hunt for food. Today it is kept alive as a skill passed down through families and clubs, built on patience and trust between falconer and bird.",
      "Falconers learn to read a bird's mood and health, to train it with the hood and lure, and to respect wild populations. Many modern falcons are captive-bred, which helps protect wild birds.",
    ],
    bodyAr: "كانت الصقارة وسيلة للصيد في الصحراء، واليوم هي مهارة تتوارثها العائلات، قائمة على الصبر والثقة بين الصقار وطيره.",
    image: "/images/falcon.jpg",
    location: "Across the UAE",
    importance: "Falconry was inscribed by UNESCO in 2010 as shared intangible heritage, in a file the UAE led together with other countries.",
    facts: ["Inscribed on UNESCO's Representative List in 2010, as a multinational file.", "The hood (burqa) keeps the falcon calm during transport.", "Captive breeding reduces pressure on wild falcons."],
    related: { events: ["ev-falconry"] },
    verification: "Documented",
    sources: [UNESCO_ICH],
  },
  {
    id: "gs-sadu",
    title: "Al Sadu: weaving the desert",
    titleAr: "السدو: نسيج البادية",
    category: "Emirati Heritage",
    body: [
      "Al Sadu is the traditional weaving of Bedouin women. They spin wool from sheep, camels and goats, dye it, and weave it on a ground loom into tents, cushions, rugs and camel decorations.",
      "Its geometric patterns, often in red, black and white, carry the memory of desert life. Weaving was also a social time when women shared news, poems and skills.",
    ],
    bodyAr: "السدو نسيج تقليدي تصنعه نساء البادية من صوف الأغنام والإبل والماعز، بنقوش هندسية تحفظ ذاكرة الصحراء.",
    image: "/images/crafts.jpg",
    imageNote: "Illustrative photo from a Liwa heritage event.",
    location: "Bedouin communities across the UAE",
    importance: "UNESCO inscribed Al Sadu in 2011 on its list of heritage in need of urgent safeguarding.",
    facts: ["Inscribed by UNESCO in 2011 (Urgent Safeguarding List).", "Woven on a horizontal ground loom.", "Patterns often reflect the desert environment."],
    related: { events: ["ev-heritage"] },
    verification: "Documented",
    sources: [UNESCO_ICH],
  },
  {
    id: "gs-gahwa",
    title: "Gahwa: the first cup of welcome",
    titleAr: "القهوة العربية: رمز الكرم",
    category: "Traditional Food",
    body: [
      "Arabic coffee is lightly roasted, brewed with cardamom and sometimes saffron, and poured from the dallah into small cups called finjan. It is served with dates as a sign of welcome.",
      "There are customs around it: the host pours with the left hand and offers with the right, and guests gently shake the cup when they have had enough.",
    ],
    bodyAr: "تُقدَّم القهوة العربية بالهيل مع التمر ترحيباً بالضيوف، ويهز الضيف الفنجان إذا اكتفى.",
    image: "/images/dallah.jpg",
    location: "Homes and majlis across the UAE",
    importance: "UNESCO inscribed Arabic coffee as a symbol of generosity in 2015.",
    facts: ["Inscribed by UNESCO in 2015, jointly with Saudi Arabia, Oman and Qatar.", "Usually served in small amounts, cup by cup.", "Cardamom is the most common spice."],
    related: { places: ["p-qahwa-room"], events: ["ev-foodcoffee"] },
    verification: "Documented",
    sources: [UNESCO_ICH],
  },
  {
    id: "gs-majlis",
    title: "The majlis: a room for listening",
    titleAr: "المجلس: مساحة للحوار",
    category: "People and Community",
    body: [
      "A majlis is a sitting place where people gather to talk, settle questions, share news and welcome guests. Cushions line the walls so everyone faces one another.",
      "Young people learn manners, poetry and history in the majlis simply by listening to their elders.",
    ],
    bodyAr: "المجلس مكان يجتمع فيه الناس للحديث وتبادل الأخبار واستقبال الضيوف، ويتعلم فيه الصغار من الكبار.",
    image: "/images/sadu.jpg",
    location: "Homes and community centres across the UAE",
    importance: "UNESCO inscribed the majlis as a cultural and social space in 2015.",
    facts: ["Inscribed by UNESCO in 2015, jointly with Saudi Arabia, Oman and Qatar.", "Coffee and dates are usually offered to guests."],
    related: { places: ["p-mz-majlis"] },
    verification: "Documented",
    sources: [UNESCO_ICH],
  },
  {
    id: "gs-talli",
    title: "Al Talli: threads of silver and gold",
    titleAr: "التلي: خيوط الفضة والذهب",
    category: "Traditional Practices",
    body: [
      "Al Talli is a traditional braiding craft. Women interlace coloured cotton threads with silver or gold-coloured metallic threads on a small cushion-like stand called the kajoojah.",
      "The braid is sewn onto the cuffs and necklines of women's dresses. A skilled maker can create many patterns, each with its own name.",
    ],
    bodyAr: "التلي حرفة تقليدية تُجدل فيها خيوط ملونة مع خيوط فضية أو ذهبية لتزيين أطراف الأثواب.",
    image: "/images/embroidery.jpg",
    imageNote: "Illustrative: metallic-thread embroidery, not Talli itself.",
    location: "Across the UAE",
    importance: "UNESCO inscribed Al Talli in 2022.",
    facts: ["Inscribed by UNESCO in 2022.", "Worked on a stand called the kajoojah.", "Used to decorate sleeves and necklines."],
    related: { events: ["ev-heritage"] },
    verification: "Documented",
    sources: [UNESCO_ICH],
  },
  {
    id: "gs-palm",
    title: "The date palm, the tree of life",
    titleAr: "النخلة: شجرة الحياة",
    category: "Desert Life",
    body: [
      "Almost every part of the date palm was used. The fruit was food, the fronds became baskets and roofs, the trunk gave beams, and the fibres made rope.",
      "Liwa's date farms still follow the palm's year, from pollination in spring to the summer harvest.",
    ],
    bodyAr: "استُخدم كل جزء من النخلة تقريباً: التمر طعام، والسعف سلال وسقوف، والجذع أخشاب، والليف حبال.",
    image: "/images/dates.jpg",
    location: "Liwa Oasis and farms across the UAE",
    importance: "Knowledge, skills and traditions of the date palm were inscribed by UNESCO in 2019, shared by many Arab countries including the UAE.",
    facts: ["Inscribed by UNESCO in 2019 as a multinational file.", "Palm fronds (saf) were woven into baskets and mats.", "Dates and coffee are served together as a welcome."],
    related: { places: ["p-liwa-groves", "p-date-market", "p-wadi-farm"], events: ["ev-farmday"] },
    verification: "Documented",
    sources: [UNESCO_ICH],
  },
  {
    id: "gs-aflaj",
    title: "Aflaj: water that runs underground",
    titleAr: "الأفلاج: الماء يجري تحت الأرض",
    category: "Traditional Practices",
    body: [
      "A falaj is a channel that carries water from an underground source or spring, by gravity, to villages and farms. Many run through tunnels to keep the water cool and stop it evaporating.",
      "Communities shared the water in turns, timed by the sun by day and by the stars at night. Keeping the channels clean was a shared responsibility.",
    ],
    bodyAr: "الفلج قناة تنقل الماء بالجاذبية من مصدر جوفي إلى المزارع، ويتقاسم الناس الماء بالدور.",
    image: "/images/falaj.jpg",
    imageNote: "Illustrative: a date-farm irrigation channel.",
    location: "Al Ain and other oasis towns",
    importance: "The UAE's aflaj traditions were inscribed by UNESCO in 2020. The Al Ain oases with their aflaj are part of a World Heritage Site.",
    facts: ["Inscribed by UNESCO in 2020.", "Water turns were traditionally timed using the sun and stars.", "Part of the Cultural Sites of Al Ain (World Heritage, 2011)."],
    related: {},
    verification: "Documented",
    sources: [UNESCO_ICH, UNESCO_WH],
  },
  {
    id: "gs-camelrace",
    title: "Camel racing: heritage at full speed",
    titleAr: "سباقات الهجن",
    category: "Desert Life",
    body: [
      "Camels have been raced at celebrations in the region for a very long time. Racing camels are bred and trained carefully, and owners know each animal's lineage.",
      "Today riders are lightweight robot jockeys, controlled by trainers who drive alongside the track.",
    ],
    bodyAr: "سباقات الهجن تقليد عريق، وتُربّى الإبل وتُدرَّب بعناية، ويستخدم اليوم راكب آلي خفيف.",
    image: "/images/camelrace.jpg",
    location: "Racetracks across the UAE, including Al Dhafra",
    importance: "Camel racing was inscribed by UNESCO in 2020, jointly by the UAE and Oman.",
    facts: ["Inscribed by UNESCO in 2020 (UAE and Oman).", "Robot jockeys replaced human riders."],
    related: {},
    verification: "Documented",
    sources: [UNESCO_ICH],
  },
  {
    id: "gs-ayyala",
    title: "Al Ayyala: drums, poetry and two rows",
    titleAr: "العيالة",
    category: "People and Community",
    body: [
      "In Al Ayyala, two rows of men face each other holding thin bamboo sticks and move together to drums while chanting poetry. Girls in traditional dress may toss their hair to the rhythm.",
      "It is performed at weddings and national celebrations, and anyone can watch.",
    ],
    bodyAr: "في العيالة يقف صفان من الرجال متقابلين يحملون العصي، ويتمايلون على إيقاع الطبول مع الشعر.",
    image: "/images/heritage.jpg",
    location: "Celebrations across the UAE",
    importance: "UNESCO inscribed Al Ayyala in 2014, jointly by the UAE and Oman.",
    facts: ["Inscribed by UNESCO in 2014 (UAE and Oman).", "Performed at weddings and national occasions."],
    related: { events: ["ev-heritage"] },
    verification: "Documented",
    sources: [UNESCO_ICH],
  },
  {
    id: "gs-taghrooda",
    title: "Al Taghrooda: poems for the journey",
    titleAr: "التغرودة: شعر الرحلة",
    category: "Desert Life",
    body: [
      "Al Taghrooda is a form of chanted Bedouin poetry. It was traditionally composed and recited by men travelling on camelback, to pass the time and keep the camels moving.",
      "The verses are often improvised and passed between two groups of riders.",
    ],
    bodyAr: "التغرودة شعر بدوي يُنشد على ظهور الإبل أثناء الرحلة، وغالباً ما يكون مرتجلاً.",
    image: "/images/camels.jpg",
    location: "Desert communities of the UAE and Oman",
    importance: "UNESCO inscribed Al Taghrooda in 2012, jointly by the UAE and Oman.",
    facts: ["Inscribed by UNESCO in 2012 (UAE and Oman).", "Often recited between two groups of riders."],
    related: {},
    verification: "Documented",
    sources: [UNESCO_ICH],
  },
  {
    id: "gs-pearl",
    title: "Pearl diving, the old work of the sea",
    titleAr: "الغوص على اللؤلؤ",
    category: "Sea and Fishing",
    body: [
      "Before oil, pearling was the backbone of the coastal economy. Each summer, boats left for months-long diving seasons. Divers held their breath and went down on a weighted rope, while a puller on deck brought them up.",
      "The trade declined in the 1930s, after cultured pearls arrived and a world economic depression hit demand.",
    ],
    bodyAr: "كان الغوص على اللؤلؤ عماد اقتصاد الساحل قبل النفط، وتراجع في ثلاثينيات القرن الماضي.",
    image: "/images/pearl.jpg",
    imageNote: "Illustrative: a gold-lipped pearl oyster, a related species.",
    location: "Gulf coast and islands, including Delma Island",
    importance: "Pearling shaped coastal towns, songs and family histories across the UAE.",
    facts: ["The diving season took place in the hot summer months.", "Delma Island was a historic pearling centre.", "Cultured pearls contributed to the decline of the trade in the 1930s."],
    related: { places: ["p-delma"] },
    verification: "Documented",
    sources: ["National Library and Archives (UAE)", "Department of Culture and Tourism – Abu Dhabi"],
  },
  {
    id: "gs-dhow",
    title: "The wooden dhow",
    titleAr: "المحامل الخشبية",
    category: "Sea and Fishing",
    body: [
      "Dhows are traditional wooden boats built by eye and memory by master shipwrights. They carried pearls, dates and goods along the Gulf and across the Indian Ocean.",
      "Some dhows still work today as cargo and fishing boats, and dhow racing keeps the sailing skills alive.",
    ],
    bodyAr: "المحامل مراكب خشبية تقليدية حملت اللؤلؤ والتمور والبضائع عبر الخليج والمحيط الهندي.",
    image: "/images/dhow.jpg",
    imageNote: "Photo taken on Dubai Creek.",
    location: "Coastal towns across the UAE",
    importance: "Dhows connected the Gulf to trade routes and remain part of coastal identity.",
    facts: ["Traditionally built without detailed drawings.", "Sail races keep the old seamanship alive."],
    related: { places: ["p-mirfa-beach"] },
    verification: "Documented",
    sources: ["Department of Culture and Tourism – Abu Dhabi"],
  },
  {
    id: "gs-barjeel",
    title: "Barjeel: the wind tower",
    titleAr: "البراجيل: تكييف الأجداد",
    category: "Architecture",
    body: [
      "A barjeel is a tower open on its sides to catch passing breezes and send them down into the rooms below. Before electricity, it made summer houses more bearable.",
      "Coral stone, gypsum and palm wood were common building materials along the coast.",
    ],
    bodyAr: "البرجيل برج مفتوح يلتقط الهواء ويدفعه إلى الغرف، وكان وسيلة للتبريد قبل الكهرباء.",
    image: "/images/barjeel.jpg",
    imageNote: "Photo from Al Fahidi Historical Neighbourhood, Dubai.",
    location: "Historic coastal neighbourhoods, such as Al Fahidi in Dubai",
    importance: "Wind towers show how traditional builders worked with the climate.",
    facts: ["Open on several sides to catch wind from any direction.", "Built from local materials such as coral stone and gypsum."],
    related: {},
    verification: "Documented",
    sources: ["Dubai Culture & Arts Authority"],
  },
  {
    id: "gs-forts",
    title: "The forts of Liwa",
    titleAr: "حصون ليوا",
    category: "Emirati Places",
    body: [
      "Mud-brick forts and watchtowers stand across the Liwa crescent. They protected oasis settlements, wells and date farms, and gave lookouts a view over the dunes.",
      "Several have been restored and can be visited today.",
    ],
    bodyAr: "تنتشر الحصون وأبراج المراقبة الطينية في ليوا، وكانت تحمي الواحات والآبار والمزارع.",
    image: "/images/liwafort.jpg",
    location: "Liwa Oasis, Al Dhafra",
    importance: "The forts show how communities protected scarce water and farmland.",
    facts: ["Built mainly from mud brick.", "Watchtowers gave a long view over the dunes."],
    related: { places: ["p-mezairaa-fort"] },
    verification: "Documented",
    sources: ["Department of Culture and Tourism – Abu Dhabi"],
  },
  {
    id: "gs-mangroves",
    title: "Mangroves: forests at the edge of the sea",
    titleAr: "القرم: غابات الساحل",
    category: "Nature and Wildlife",
    body: [
      "The grey mangrove (Avicennia marina) grows in the salty shallows of the UAE coast. Its pencil-like breathing roots poke up through the mud.",
      "Mangroves shelter young fish and crabs, feed birds, protect the shore from erosion and store carbon in their soil.",
    ],
    bodyAr: "ينمو القرم في المياه المالحة الضحلة، ويوفر مأوى للأسماك والطيور ويحمي الشاطئ من التآكل.",
    image: "/images/mangroves.jpg",
    location: "Abu Dhabi coast and islands",
    importance: "Mangroves are one of the UAE's most valuable coastal habitats.",
    facts: ["The grey mangrove is the main species in the UAE.", "They act as nurseries for young fish.", "Their soils store carbon."],
    related: {},
    verification: "Documented",
    sources: ["Environment Agency – Abu Dhabi"],
  },
  {
    id: "gs-dugong",
    title: "The dugong, gentle grazer of the Gulf",
    titleAr: "الأطوم: بقرة البحر",
    category: "Sea and Fishing",
    body: [
      "Dugongs are marine mammals that graze on seagrass meadows. They surface quietly to breathe and can live for decades.",
      "Abu Dhabi's waters hold one of the largest dugong populations in the world, so protecting seagrass here matters globally.",
    ],
    bodyAr: "الأطوم حيوان بحري يتغذى على الأعشاب البحرية، وتضم مياه أبوظبي واحدة من أكبر تجمعاته في العالم.",
    image: "/images/dugong.jpg",
    imageNote: "Photo taken in the Andaman Islands.",
    location: "Shallow seagrass beds off Abu Dhabi",
    importance: "Listed as Vulnerable by the IUCN; seagrass protection is key to its survival.",
    facts: ["IUCN status: Vulnerable (global).", "Feeds almost entirely on seagrass.", "Abu Dhabi hosts one of the largest populations worldwide."],
    related: {},
    verification: "Documented",
    sources: [IUCN, "Environment Agency – Abu Dhabi"],
  },
  {
    id: "gs-turtle",
    title: "Hawksbill turtles on quiet beaches",
    titleAr: "السلحفاة صقرية المنقار",
    category: "Nature and Wildlife",
    body: [
      "Hawksbill turtles nest on undisturbed beaches of Abu Dhabi's islands. Females return to lay eggs in the sand, and hatchlings head for the sea at night.",
      "Lights, litter and disturbance on beaches can confuse hatchlings, so nesting sites are protected and their exact locations are not shared.",
    ],
    bodyAr: "تعشش السلاحف صقرية المنقار على شواطئ الجزر الهادئة، ولا تُنشر مواقع أعشاشها حمايةً لها.",
    image: "/images/turtle.jpg",
    imageNote: "Photo taken in the Red Sea, Egypt.",
    location: "Offshore islands of Abu Dhabi (exact sites withheld)",
    importance: "Listed as Critically Endangered by the IUCN.",
    facts: ["IUCN status: Critically Endangered (global).", "Hatchlings use the natural light of the horizon to find the sea."],
    related: { events: ["ev-cleanup"] },
    verification: "Documented",
    sources: [IUCN, "Environment Agency – Abu Dhabi"],
  },
  {
    id: "gs-oryx",
    title: "The return of the Arabian oryx",
    titleAr: "عودة المها العربي",
    category: "Nature and Wildlife",
    body: [
      "By 1972 the Arabian oryx had been hunted to extinction in the wild. Captive herds, including in Abu Dhabi, were used to breed animals for release back into protected deserts.",
      "In 2011 it became the first animal to move from 'Extinct in the Wild' back to 'Vulnerable' on the IUCN Red List.",
    ],
    bodyAr: "انقرض المها العربي في البرية عام 1972، ثم أعيد إطلاقه بفضل برامج الإكثار، وأصبح عام 2011 مصنفاً «معرّضاً للخطر» بدلاً من «منقرض في البرية».",
    image: "/images/oryx.jpg",
    location: "Protected areas, including Sir Bani Yas Island",
    importance: "One of the world's best-known conservation recoveries.",
    facts: ["Extinct in the wild by 1972.", "Downlisted to Vulnerable by the IUCN in 2011.", "Can go long periods without drinking."],
    related: { places: ["p-sirbaniyas"] },
    verification: "Documented",
    sources: [IUCN],
  },
  {
    id: "gs-flamingo",
    title: "Flamingos in the wetland",
    titleAr: "طيور الفلامنجو في الوثبة",
    category: "Nature and Wildlife",
    body: [
      "Greater flamingos gather in the salty lagoons of Al Wathba Wetland Reserve near Abu Dhabi, filtering tiny creatures from the water with their bent beaks.",
      "Their pink colour comes from pigments in what they eat.",
    ],
    bodyAr: "تتجمع طيور الفلامنجو الكبيرة في محمية الوثبة للأراضي الرطبة، ويأتي لونها الوردي من غذائها.",
    image: "/images/flamingo.jpg",
    imageNote: "Illustrative flock photographed in India.",
    location: "Al Wathba Wetland Reserve, Abu Dhabi",
    importance: "The reserve protects an important wetland for resident and migrating birds.",
    facts: ["Pink colour comes from carotenoid pigments in their food.", "They feed with their heads upside down."],
    related: {},
    verification: "Documented",
    sources: ["Environment Agency – Abu Dhabi"],
  },
  {
    id: "gs-henna",
    title: "Henna for celebration",
    titleAr: "الحناء",
    category: "Emirati Heritage",
    body: [
      "Henna paste is made from the dried leaves of the henna plant (Lawsonia inermis). It is drawn on hands and feet before weddings and Eid, leaving a reddish-brown stain.",
      "Designs range from simple filled palms to fine floral patterns.",
    ],
    bodyAr: "تُصنع الحناء من أوراق نبتة الحناء، وتُرسم على الأيدي والأقدام في الأعراس والأعياد.",
    image: "/images/henna.jpg",
    location: "Homes and salons across the UAE",
    importance: "Henna marks joyful occasions and is shared between generations of women.",
    facts: ["Made from Lawsonia inermis leaves.", "Applied before weddings and Eid."],
    related: {},
    verification: "Documented",
    sources: ["Department of Culture and Tourism – Abu Dhabi"],
  },
  {
    id: "gs-luqaimat",
    title: "Luqaimat: little bites of sweetness",
    titleAr: "اللقيمات",
    category: "Traditional Food",
    body: [
      "Luqaimat are small balls of dough, fried until golden and drizzled with date syrup (dibs), sometimes with sesame on top.",
      "They are especially loved during Ramadan and are often shared with neighbours.",
    ],
    bodyAr: "اللقيمات كرات عجين مقلية تُسقى بدبس التمر، وتشتهر في رمضان.",
    image: "/images/luqaimat.jpg",
    imageNote: "Illustrative: a similar fried dough sweet.",
    location: "Homes across the UAE",
    importance: "A shared sweet that brings families and neighbours together.",
    facts: ["Topped with date syrup.", "Often flavoured with cardamom or saffron."],
    related: { events: ["ev-foodcoffee"] },
    verification: "Documented",
    sources: ["Department of Culture and Tourism – Abu Dhabi"],
  },
  {
    id: "gs-suhail",
    title: "Suhail: the star that ends the summer",
    titleAr: "نجم سهيل وتقويم الصحراء",
    category: "Desert Life",
    body: [
      "Desert communities read the sky as a calendar. The rising of Suhail (Canopus) before dawn in late summer was a sign that the worst heat would soon break.",
      "Stars also guided travellers across the dunes and sailors at sea.",
    ],
    bodyAr: "كان طلوع نجم سهيل في أواخر الصيف علامة على قرب انكسار الحر، وكانت النجوم دليلاً للمسافرين.",
    image: "/images/milkyway.jpg",
    imageNote: "Illustrative night sky photographed outside the UAE.",
    location: "Dark desert skies, such as Liwa",
    importance: "Traditional star knowledge linked the sky to seasons, farming and travel.",
    facts: ["Suhail is the star known in English as Canopus.", "Its dawn rising is seen in late August in the Gulf."],
    related: { places: ["p-darksky"], events: ["ev-stargazing"] },
    verification: "Documented",
    sources: ["Traditional Gulf star calendars (general knowledge)"],
  },
  {
    id: "gs-moreeb",
    title: "Moreeb: the great dune",
    titleAr: "تل مرعب",
    category: "Emirati Places",
    body: [
      "Moreeb Dune rises near Liwa as one of the tallest dunes in the UAE. Its steep face draws crowds in winter.",
      "The surrounding sands are part of the edge of the Rub' al Khali, the Empty Quarter.",
    ],
    bodyAr: "تل مرعب من أعلى الكثبان الرملية في الدولة، ويقع قرب ليوا على أطراف الربع الخالي.",
    image: "/images/dunes.jpg",
    imageNote: "Illustrative Rub' al Khali dunes.",
    location: "Near Liwa, Al Dhafra",
    importance: "A landmark of Al Dhafra's desert landscape and winter gatherings.",
    facts: ["One of the tallest dunes in the UAE.", "Sits on the edge of the Rub' al Khali."],
    related: { places: ["p-moreeb", "p-darksky"] },
    verification: "Documented",
    sources: ["Department of Culture and Tourism – Abu Dhabi"],
  },
  {
    id: "gs-liwa",
    title: "Liwa Oasis",
    titleAr: "واحة ليوا",
    category: "Emirati Places",
    body: [
      "Liwa is a crescent of villages and date farms on the northern edge of the Rub' al Khali. Fresh groundwater made farming possible here.",
      "It is the historic homeland of the Bani Yas tribes.",
    ],
    bodyAr: "ليوا هلال من القرى ومزارع النخيل على أطراف الربع الخالي، وهي الموطن التاريخي لقبائل بني ياس.",
    image: "/images/liwa.jpg",
    location: "Liwa, Al Dhafra",
    importance: "Liwa's history is tied to the founding families of Abu Dhabi and Dubai.",
    facts: ["Lies on the northern edge of the Empty Quarter.", "Known for its date farms."],
    related: { places: ["p-liwa-groves", "p-mezairaa-fort"] },
    verification: "Documented",
    sources: ["Department of Culture and Tourism – Abu Dhabi"],
  },
  {
    id: "gs-alain",
    title: "Al Ain: oases and World Heritage",
    titleAr: "العين: واحات وتراث عالمي",
    category: "Emirati Places",
    body: [
      "Al Ain's oases are shaded by thousands of date palms, watered by aflaj. Nearby are ancient tombs at Jebel Hafit and settlements at Hili and Bidaa Bint Saud.",
      "Together these places are a UNESCO World Heritage Site.",
    ],
    bodyAr: "تضم العين واحات نخيل تسقيها الأفلاج، ومواقع أثرية في جبل حفيت والهيلي وبدع بنت سعود، وهي مدرجة في التراث العالمي.",
    image: "/images/palms.jpg",
    location: "Al Ain, Abu Dhabi",
    importance: "The Cultural Sites of Al Ain were inscribed on the World Heritage List in 2011.",
    facts: ["World Heritage Site since 2011.", "Includes Hafit, Hili, Bidaa Bint Saud and the oasis areas."],
    related: {},
    verification: "Documented",
    sources: [UNESCO_WH],
  },
];

export const storyById = (id: string) => ghafStories.find((s) => s.id === id);

// ─── Community memories ─────────────────────────────────

export type MemoryKind = "Family story" | "Photo" | "Memory" | "Recipe" | "Place" | "Environmental observation";
export const MEMORY_KINDS: MemoryKind[] = ["Family story", "Memory", "Recipe", "Place", "Photo", "Environmental observation"];
export type MemoryStatus = "Pending review" | "Approved" | "Needs changes" | "Rejected";
export type Attribution = "Full name" | "First name only" | "Anonymous";
export type MemoryPrivacy = "Public after review" | "Moderators only";

export interface GhafMemory {
  id: string;
  kind: MemoryKind;
  category: GhafCategory;
  title: string;
  body: string;
  image?: string;
  /** Whether a photo may be shown publicly once approved. Off by default. */
  imagePublic: boolean;
  attribution: Attribution;
  authorName: string;
  submittedBy: string;
  consent: { ownWords: boolean; peopleAgreed: boolean; noPrivateInfo: boolean };
  privacy: MemoryPrivacy;
  status: MemoryStatus;
  moderatorNote?: string;
  at: string;
  fictional: boolean;
}

export function displayAuthor(m: Pick<GhafMemory, "attribution" | "authorName">) {
  if (m.attribution === "Anonymous") return "A community member";
  if (m.attribution === "First name only") return m.authorName.split(" ")[0];
  return m.authorName;
}

/** Seeded, clearly fictional memories in different review states. Names are the app's demo personas. */
export const seedMemories: GhafMemory[] = [
  {
    id: "gm-1",
    kind: "Family story",
    category: "Local Memories",
    title: "Luqaimat Thursdays at my grandmother's",
    body: "Every Thursday the whole family gathered in my grandmother's courtyard. She fried luqaimat in a big pan and we children had to wait until the date syrup was poured. The first plate always went to the neighbours.",
    imagePublic: false,
    attribution: "First name only",
    authorName: "Reem Ali",
    submittedBy: "u-reem",
    consent: { ownWords: true, peopleAgreed: true, noPrivateInfo: true },
    privacy: "Public after review",
    status: "Approved",
    at: "2026-12-05T18:20:00+04:00",
    fictional: true,
  },
  {
    id: "gm-2",
    kind: "Environmental observation",
    category: "Nature and Wildlife",
    title: "Fox tracks after a windless night",
    body: "On a still winter morning near the dunes outside Madinat Zayed, I found a neat line of small paw prints crossing the sand toward a ghaf. Fox tracks, I think. By midday the wind had erased them.",
    imagePublic: false,
    attribution: "Full name",
    authorName: "Khalid Juma",
    submittedBy: "u-khalid",
    consent: { ownWords: true, peopleAgreed: true, noPrivateInfo: true },
    privacy: "Public after review",
    status: "Approved",
    at: "2026-12-09T08:05:00+04:00",
    fictional: true,
  },
  {
    id: "gm-3",
    kind: "Memory",
    category: "Sea and Fishing",
    title: "Mending nets with my uncle in Mirfa",
    body: "My uncle taught me to mend fishing nets on the beach in the evenings. He said a good net is like a good family: every knot holds the others.",
    image: "/images/beach.jpg",
    imagePublic: false,
    attribution: "First name only",
    authorName: "Alia Nasser",
    submittedBy: "u-alia",
    consent: { ownWords: true, peopleAgreed: true, noPrivateInfo: true },
    privacy: "Public after review",
    status: "Pending review",
    at: "2026-12-13T20:40:00+04:00",
    fictional: true,
  },
  {
    id: "gm-4",
    kind: "Photo",
    category: "Local Memories",
    title: "Old family photo at the farm",
    body: "A photo of my grandfather and cousins at our farm in the 1990s.",
    image: "/images/palms.jpg",
    imagePublic: false,
    attribution: "Anonymous",
    authorName: "Hamad Sultan",
    submittedBy: "u-hamad",
    consent: { ownWords: true, peopleAgreed: false, noPrivateInfo: true },
    privacy: "Moderators only",
    status: "Pending review",
    at: "2026-12-14T09:10:00+04:00",
    fictional: true,
  },
  {
    id: "gm-5",
    kind: "Recipe",
    category: "Traditional Food",
    title: "Saffron balaleet for Eid mornings",
    body: "Sweet vermicelli with saffron and cardamom, topped with a thin omelette. My mother's version adds rose water.",
    imagePublic: false,
    attribution: "Full name",
    authorName: "Saeed Mubarak",
    submittedBy: "u-saeed",
    consent: { ownWords: true, peopleAgreed: true, noPrivateInfo: true },
    privacy: "Public after review",
    status: "Needs changes",
    moderatorNote: "Lovely! Could you add the quantities and how long to cook the vermicelli, so others can make it?",
    at: "2026-12-11T13:30:00+04:00",
    fictional: true,
  },
  {
    id: "gm-6",
    kind: "Environmental observation",
    category: "Nature and Wildlife",
    title: "Turtle nest on the island",
    body: "Found a turtle nest yesterday — exact coordinates and my phone number included so people can visit.",
    imagePublic: false,
    attribution: "Full name",
    authorName: "Saeed Mubarak",
    submittedBy: "u-saeed",
    consent: { ownWords: true, peopleAgreed: true, noPrivateInfo: false },
    privacy: "Public after review",
    status: "Rejected",
    moderatorNote: "We can't publish nest locations of protected species or personal phone numbers. Please report nests to the environment authority instead.",
    at: "2026-12-07T10:00:00+04:00",
    fictional: true,
  },
];
