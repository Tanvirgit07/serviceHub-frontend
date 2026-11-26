export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: "Appliances" | "Cleaning" | "Plumbing" | "Electrical" | "Painting";
  date: string;
  readTime: string;
  image: string;
  author: string;
  body: string[];
}

const img = (id: string) => `https://images.unsplash.com/${id}?q=80&w=1200&auto=format&fit=crop`;

export const BLOG_POSTS: BlogPost[] = [
  {
    id: "b1", slug: "5-signs-your-ac-needs-servicing", category: "Appliances", date: "2026-11-18", readTime: "5 min read",
    title: "5 Signs Your AC Needs Servicing Before Summer", author: "Tanvir Cooling Solutions", image: img("photo-1621905251189-08b45d6a269e"),
    excerpt: "Weak airflow, strange smells and rising bills are early warnings. Catch them before the heat arrives.",
    body: [
      "An air conditioner rarely fails without warning. Most breakdowns start with small symptoms that are easy to ignore — until the hottest week of the year.",
      "Weak airflow is the most common sign. Clogged filters and dirty coils force the compressor to work harder, which also pushes your electricity bill up.",
      "Unusual noises, water leaking from the indoor unit and a musty smell all point to buildup inside the system. A chemical wash and gas pressure check usually fixes them.",
      "Book a servicing visit every six months. It costs far less than an emergency repair and keeps cooling efficient all season.",
    ],
  },
  {
    id: "b2", slug: "deep-cleaning-checklist-for-your-home", category: "Cleaning", date: "2026-11-10", readTime: "4 min read",
    title: "The Deep Cleaning Checklist Every Home Needs", author: "Sparkle Cleaners Ltd.", image: img("photo-1581578731548-c64695cc6952"),
    excerpt: "Go beyond the daily wipe-down. Here is a room-by-room checklist professionals use.",
    body: [
      "Daily cleaning keeps a home tidy, but dust, grease and limescale build up in places we rarely reach.",
      "Start with the kitchen: degrease the chimney and stovetop, clean behind appliances and descale the sink. Move on to bathrooms, where tile grout and taps need attention.",
      "Don't forget soft furnishings. Steam-washing sofas and carpets removes allergens that vacuuming misses.",
      "A professional deep clean once or twice a year resets the whole house and makes regular cleaning much easier.",
    ],
  },
  {
    id: "b3", slug: "how-to-spot-a-hidden-pipe-leak", category: "Plumbing", date: "2026-10-29", readTime: "6 min read",
    title: "How to Spot a Hidden Pipe Leak Early", author: "Dhaka Plumbing Care", image: img("photo-1585704032915-c3400ca199e7"),
    excerpt: "A tiny drip can waste thousands of litres. Learn the quiet signs of a leak inside your walls.",
    body: [
      "Hidden leaks do their damage slowly: peeling paint, damp patches and a sudden rise in the water bill.",
      "Turn off every tap and check your water meter. If it still moves, water is escaping somewhere in the system.",
      "Listen for hissing near walls and check under sinks regularly. Early repairs cost a fraction of repairing water damage.",
      "If you suspect a leak, book a plumber the same day — pressure testing finds the source without breaking walls.",
    ],
  },
  {
    id: "b4", slug: "electrical-safety-tips-for-every-household", category: "Electrical", date: "2026-10-15", readTime: "5 min read",
    title: "Electrical Safety Tips for Every Household", author: "VoltMaster Electricians", image: img("photo-1621905251189-08b45d6a269e"),
    excerpt: "Overloaded sockets and old wiring cause most home electrical fires. Simple habits prevent them.",
    body: [
      "Electricity is safe when the system is maintained and used correctly. Most incidents come from overloaded sockets, damaged cables and ageing switchboards.",
      "Avoid daisy-chaining extension boards, and replace any cable with cracked insulation. Warm switches or a burning smell mean you should switch off and call an electrician.",
      "Have your wiring inspected every few years, especially in older buildings, and make sure circuit breakers are rated correctly.",
      "Never attempt repairs on a live circuit. A certified electrician has the tools and training to do it safely.",
    ],
  },
  {
    id: "b5", slug: "choosing-the-right-paint-finish", category: "Painting", date: "2026-09-30", readTime: "4 min read",
    title: "Choosing the Right Paint Finish for Each Room", author: "ColorCraft Painters", image: img("photo-1562259949-e8e7689d7828"),
    excerpt: "Matte, satin or gloss? The finish matters as much as the colour. Here is how to choose.",
    body: [
      "The finish changes how a colour looks and how easy the wall is to clean.",
      "Matte hides imperfections and suits bedrooms and living rooms. Satin and eggshell handle moisture and scrubbing, making them ideal for kitchens and hallways.",
      "Use gloss sparingly — on trims, doors and windows where durability counts.",
      "Prepare walls properly with putty and primer first. Good preparation is what makes any finish last.",
    ],
  },
  {
    id: "b6", slug: "monthly-home-maintenance-routine", category: "Appliances", date: "2026-09-12", readTime: "3 min read",
    title: "A 30-Minute Monthly Home Maintenance Routine", author: "FixIt Appliance Care", image: img("photo-1621905251189-08b45d6a269e"),
    excerpt: "Small monthly checks stop expensive breakdowns. Here is a routine that fits into half an hour.",
    body: [
      "Home maintenance works best as a habit rather than a project.",
      "Once a month, rinse AC filters, check fridge door seals, test smoke alarms and look under sinks for moisture.",
      "Write down anything unusual so a technician can diagnose it faster when you book a visit.",
      "Prevention is cheaper than repair — and it keeps appliances running efficiently for years.",
    ],
  },
];

export const BLOG_CATEGORIES = ["All", "Appliances", "Cleaning", "Plumbing", "Electrical", "Painting"] as const;

export const getPostBySlug = (slug: string) => BLOG_POSTS.find((p) => p.slug === slug);
export const getLatestPosts = (n = 3) => [...BLOG_POSTS].sort((a, b) => b.date.localeCompare(a.date)).slice(0, n);
export const getRelatedPosts = (slug: string, n = 3) => {
  const cur = getPostBySlug(slug);
  const same = BLOG_POSTS.filter((p) => p.slug !== slug && p.category === cur?.category);
  const rest = BLOG_POSTS.filter((p) => p.slug !== slug && p.category !== cur?.category);
  return [...same, ...rest].slice(0, n);
};
