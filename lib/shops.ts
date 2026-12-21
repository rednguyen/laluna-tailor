export type ShopTier = "premium" | "highlyRecommended" | "goodValue";

/** Card size: "featured" large, "medium" full width, "compact" two per row. */
export type ShopCardVariant = "featured" | "medium" | "compact";

/** Tiers in display order, with the label guests see, its icon and the card size. */
export const shopTiers: { id: ShopTier; label: string; icon: string; variant: ShopCardVariant }[] = [
  { id: "premium", label: "Our Premium Choice", icon: "✦", variant: "featured" },
  { id: "highlyRecommended", label: "Highly Recommended", icon: "◆", variant: "medium" },
  { id: "goodValue", label: "Good Value", icon: "●", variant: "compact" },
];

export type Shop = {
  id: string;
  name: string;
  address: string;
  logo: string;
  coverImage: string;
  description: string;
  tier: ShopTier;
};

export const shops: Shop[] = [
  {
    id: "bebe-tailor",
    name: "BeBe Tailor",
    tier: "premium",
    address: "05-07 Hoang Dieu, Hoi An, Da Nang, Vietnam",
    logo: "/shops/bebe-tailor.png",
    coverImage: "/shops/bebe-tailor-cover.jpg",
    description: "-BeBe Tailor was founded by Miss Be, who gathered a handful of relatives skilled in tailoring and set out to make the perfect garment for every customer, after being disappointed by the quality and service elsewhere in town. Word spread quickly, and the small family shop grew into three stores in Hoi An that have served more than 70,000 customers.\n\n-Today BeBe has a team of around 160, many of them family, and that family spirit is what the shop credits for its success. The same warmth and trust shared within the team is extended to everyone who walks through the door: at BeBe, you are treated not just as a customer, but as part of the family.",
  },
  {
    id: "tuong-tailor",
    name: "Tuong Tailor",
    tier: "highlyRecommended",
    address: "67 Tran Hung Dao, Hoi An, Da Nang, Vietnam",
    logo: "/shops/tuong-tailor.png",
    coverImage: "/shops/tuong-tailor-cover.jpg",
    description: "-Tuong Tailoring blends traditional craftsmanship with modern technology. Our garments are tailored to give an excellent fit, with attention to detail and styling. The finest quality fabrics are sourced from specialist manufacturers in Hoi An Viet Nam. Each garment is tailored individually to suit the requirements of the client. Along its journey with our skilled workforce, each process is measured to ensure a world-class product and customer satisfaction.\n\n-What started as a humble and small business offering tailoring services has now grown bigger over the years to serve customers around the world. With over 20 years of experience, we at Tuong  Tailoring and Clothing make sure that we always produce and grant quality tailoring and alteration. Our services are perfect for people who want to make the best out of their apparel. Big events and special occasions? That's our specialty!",
  },
  {
    id: "yaly-tailor",
    name: "Yaly Couture Tailor",
    tier: "highlyRecommended",
    address: "47 Nguyen Thai Hoc, Hoi An, Da Nang, Vietnam",
    logo: "/shops/yaly-tailor.png",
    coverImage: "/shops/yaly-tailor-cover.jpg",
    description: "-Yaly Couture began in 1995 as a tiny market stall in Hoi An's Old Town, with a single sewing machine and a big ambition. Its founder, Hoi An native Trinh Diem Quynh (Ms. Quynh), set out to bring local Vietnamese tailoring up to international luxury standards. Careful pattern cutting, premium natural fabrics and a rule of never outsourcing earned the stall a global reputation among travelers, diplomats and fashion insiders.\n\n-Three decades on, Yaly has grown into one of Vietnam's best-known tailoring houses, with three multi-story ateliers across Hoi An and more than 300 in-house artisans, designers and master tailors. Its collections, shown on international runways, blend traditional Vietnamese silk craftsmanship with contemporary fashion, while keeping the fast, made-to-measure service that made Hoi An famous.",
  },
  {
    id: "blue-xanh-tailor",
    name: "Blue Ms. Tam Tam",
    tier: "goodValue",
    address: "56 Tran Hung Dao, Hoi An, Da Nang, Vietnam",
    logo: "/shops/blue-xanh-tailor.png",
    coverImage: "/shops/blue-xanh-tailor-cover.jpg",
    description: "-Blue Ms. Tam Tam was founded more than 20 years ago by Ms. Tam Tam at 56 Tran Hung Dao. What began as a small local tailor shop has become a favourite of international travelers visiting Hoi An.\n\n-The shop sits in a traditional heritage building in Minh An ward, in the heart of the Ancient Town: a reminder of Hoi An's past as a busy trading port, where textile merchants and skilled artisans met.\n\n-Unlike the large, factory-style tailors in town, Blue Ms. Tam Tam is known for the personal touch of its owner. Returning guests fondly call her \"Auntie Tam Tam\": she greets visitors herself, helps them choose fabrics and checks every fitting. With little advertising, the shop has grown mostly through repeat customers and personal recommendations.",
  },
  {
    id: "bao-diep-tailor",
    name: "Bao Diep Tailor",
    tier: "goodValue",
    address: "28 Tran Hung Dao, Hoi An, Da Nang, Vietnam",
    logo: "/shops/bao-diep-tailor.png",
    coverImage: "/shops/bao-diep-tailor-cover.jpg",
    description: "-Bao Diep Tailor is one of the most trusted tailor shops in Hoi An, specializing in custom-made suits and party dresses for both local and international customers. With a team of highly skilled tailors boasting over 15 years of professional experience, we are committed to delivering elegant, well-fitted, and uniquely designed garments tailored to each customer’s style and measurements.\n\n-With more than 15 years of tailoring experience, our team understands every detail—from body shape and fabric behavior to design styles. This ensures that each product fits perfectly, looks refined, and matches the customer’s personality.\n\n-If you are looking for a reliable tailor in Hoi An specializing in custom suits and party dresses, Bảo Diệp Tailor is the perfect choice. With exceptional craftsmanship, premium materials, and professional service, we are proud to be one of the must-visit tailor shops in Hoi An.",
  },
];
