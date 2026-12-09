export type ShopTier = "luxury" | "premium" | "value";

/** Tiers in display order, with the label guests see. */
export const shopTiers: { id: ShopTier; label: string }[] = [
  { id: "luxury", label: "Luxury" },
  { id: "premium", label: "Premium" },
  { id: "value", label: "Value" },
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
    tier: "luxury",
    address: "05-07 Hoang Dieu, Hoi An, Da Nang, Vietnam",
    logo: "/shops/bebe-tailor.png",
    coverImage: "/shops/bebe-tailor-cover.jpg",
    description: "-BeBe Tailor was founded by Miss Be, who gathered a handful of relatives skilled in tailoring and set out to make the perfect garment for every customer, after being disappointed by the quality and service elsewhere in town. Word spread quickly, and the small family shop grew into three stores in Hoi An that have served more than 70,000 customers.\n\n-Today BeBe has a team of around 160, many of them family, and that family spirit is what the shop credits for its success. The same warmth and trust shared within the team is extended to everyone who walks through the door: at BeBe, you are treated not just as a customer, but as part of the family.",
  },
  {
    id: "yaly-tailor",
    name: "Yaly Couture Tailor",
    tier: "luxury",
    address: "47 Nguyễn Thái Học, Old Town, Hội An, Đà Nẵng, Vietnam",
    logo: "/shops/yaly-tailor.png",
    coverImage: "/shops/yaly-tailor-cover.jpg",
    description: "-Yaly Couture began in 1995 as a tiny market stall in Hoi An's Old Town, with a single sewing machine and a big ambition. Its founder, Hoi An native Trinh Diem Quynh (Ms. Quynh), set out to bring local Vietnamese tailoring up to international luxury standards. Careful pattern cutting, premium natural fabrics and a rule of never outsourcing earned the stall a global reputation among travelers, diplomats and fashion insiders.\n\n-Three decades on, Yaly has grown into one of Vietnam's best-known tailoring houses, with three multi-story ateliers across Hoi An and more than 300 in-house artisans, designers and master tailors. Its collections, shown on international runways, blend traditional Vietnamese silk craftsmanship with contemporary fashion, while keeping the fast, made-to-measure service that made Hoi An famous.",
  },
  {
    id: "tuong-tailor",
    name: "Tuong Tailor",
    tier: "luxury",
    address: "67 Tran Hung Dao, Hoi An, Da Nang, Vietnam",
    logo: "/shops/tuong-tailor.png",
    coverImage: "/shops/tuong-tailor-cover.jpg",
    description: "-Tuong Tailoring blends traditional craftsmanship with modern technology. Our garments are tailored to give an excellent fit, with attention to detail and styling. The finest quality fabrics are sourced from specialist manufacturers in Hoi An Viet Nam. Each garment is tailored individually to suit the requirements of the client. Along its journey with our skilled workforce, each process is measured to ensure a world-class product and customer satisfaction.\n\n-What started as a humble and small business offering tailoring services has now grown bigger over the years to serve customers around the world. With over 20 years of experience, we at Tuong  Tailoring and Clothing make sure that we always produce and grant quality tailoring and alteration. Our services are perfect for people who want to make the best out of their apparel. Big events and special occasions? That's our specialty!",
  },
  {
    id: "blue-xanh-tailor",
    name: "Blue Xanh Tailor",
    tier: "premium",
    address: "56 Tran Hung Dao, Hoi An, Da Nang, Vietnam",
    logo: "/shops/blue-xanh-tailor.png",
    coverImage: "/shops/blue-xanh-tailor-cover.jpg",
    description: "-Blue Xanh is a local tailor shop in Hoi An offering custom-made clothing for men and women. From business suits and dresses to casual wear, customers can choose from a wide selection of fabrics and personalized designs. With measurement consultations and fitting sessions, the shop aims to provide garments tailored to each customer's preferences and style.\n\n-Located in the heart of Hoi An, Blue Xanh offers made-to-measure clothing crafted to suit your style and fit. Whether you're looking for a tailored suit, an elegant dress, or everyday apparel, the experienced team helps guide you through fabric selection, design options, and fittings to create clothing tailored to your preferences.",
  },
  {
    id: "beri-tailor",
    name: "Beri Tailor",
    tier: "premium",
    address: "663 Đ. Hai Bà Trưng, Hội An, Đà Nẵng 55000, Vietnam",
    logo: "/shops/beri-tailor.png",
    coverImage: "/shops/beri-tailor-cover.jpg",
    description: "-Beri Tailor is a workshop run by three sisters, built on more than 30 years of family tailoring craft. It offers a calm, personal alternative to the busy, high-pressure tourist shops of Hoi An.\n\n-Stepping inside feels less like walking into a store and more like visiting a family studio. The sisters grew up surrounded by bolts of fabric and sewing machines, and the patterns and fitting techniques passed down over three decades give their work a quiet confidence.",
  },
  {
    id: "bao-diep-tailor",
    name: "Bao Diep Tailor",
    tier: "value",
    address: "28 Tran Hung Dao, Hoi An, Da Nang, Vietnam",
    logo: "/shops/bao-diep-tailor.png",
    coverImage: "/shops/bao-diep-tailor-cover.jpg",
    description: "-Bao Diep Tailor is one of the most trusted tailor shops in Hoi An, specializing in custom-made suits and party dresses for both local and international customers. With a team of highly skilled tailors boasting over 15 years of professional experience, we are committed to delivering elegant, well-fitted, and uniquely designed garments tailored to each customer’s style and measurements.\n\n-With more than 15 years of tailoring experience, our team understands every detail—from body shape and fabric behavior to design styles. This ensures that each product fits perfectly, looks refined, and matches the customer’s personality.\n\n-If you are looking for a reliable tailor in Hoi An specializing in custom suits and party dresses, Bảo Diệp Tailor is the perfect choice. With exceptional craftsmanship, premium materials, and professional service, we are proud to be one of the must-visit tailor shops in Hoi An.",
  },
  {
    id: "45-thu-tailor",
    name: "45 Thu Tailor",
    tier: "value",
    address: "06 Hoàng Diệu, St, Hội An, Đà Nẵng 51000, Vietnam",
    logo: "/shops/45-thu-tailor.png",
    coverImage: "/shops/45-thu-tailor-cover.jpg",
    description: "-45 Thu Tailor is a family-run shop with more than 15 years of tailoring experience in Hoi An. Visitors love its warm, relaxed atmosphere: there's no pressure to buy, and the team takes time to help you choose fabrics and small details such as coconut buttons, sketch your design and take your measurements, often with a complimentary drink and local tips while you wait.\n\n-From everyday wardrobe pieces to special-occasion outfits like wedding suits, 45 Thu Tailor makes clothing to suit your style. Short on time? The shop also offers rush service before you leave town, and many travelers order again remotely once they're back home.",
  },
];
