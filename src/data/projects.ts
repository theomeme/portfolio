import pilar from "../assets/pilar.jpg";
import gearberry from "../assets/gearberry.jpg";

export type Status = "live" | "dev" | "plan";

export type Project = {
  name: string;
  status: Status;
  statusLabel: string;
  text: string;
  stack: string;
  links?: { label: string; href: string }[];
  image?: { src: ImageMetadata; alt: string; href: string };
};

export const featured: Project[] = [
  {
    name: "Pilar",
    status: "dev",
    statusLabel: "MVP",
    text: "Pilar helps sellers list a one-of-a-kind item on three marketplaces without selling it twice. Catalogue, manual sales and stock value work today. Automatic sync with Mercado Livre and Amazon is in development.",
    stack: "Next.js, TypeScript, Supabase, PostgreSQL",
    links: [
      { label: "App code", href: "https://github.com/theomeme/pilar-app" },
      { label: "Waitlist page", href: "https://a3-kickoff-landpage.pages.dev/" },
    ],
    image: {
      src: pilar,
      alt: "Pilar landing page: a Roman arch beside the headline Evite vender a mesma peça duas vezes and a waitlist form",
      href: "https://a3-kickoff-landpage.pages.dev/",
    },
  },
  {
    name: "Gearberry",
    status: "dev",
    statusLabel: "In development",
    text: "Gearberry is a farming game. You connect machines to feed your pets, then walk the farm in first person and follow an apple from the orchard to the bowl.",
    stack: "Godot 4, C#",
    links: [{ label: "Game code", href: "https://github.com/theomeme/gearberry" }],
    image: {
      src: gearberry,
      alt: "Gearberry: a round orange and white pet eating from a bowl fed by glass tubes, with a barn and a windmill behind",
      href: "https://github.com/theomeme/gearberry",
    },
  },
];

export const others: Project[] = [
  {
    name: "PR Guard",
    status: "live",
    statusLabel: "In use",
    text: "PR Guard uses Claude to review every pull request against the repository's own architecture rules. One blocker fails the check and stops the merge. It runs on the Pilar and Gearberry repositories.",
    stack: "GitHub Actions, Claude, JSON schema",
    links: [{ label: "Workflow code", href: "https://github.com/theomeme/pr-guard" }],
  },
  {
    name: "Home server",
    status: "live",
    statusLabel: "Running",
    text: "I host and maintain my own services on a Proxmox machine at home.",
    stack: "Proxmox, self-hosting",
  },
  {
    name: "Running shoe picker",
    status: "plan",
    statusLabel: "Planned",
    text: "It will suggest shoes from your training log and current training phase. Marathon mileage gets cushioned shoes, and speed work gets light ones.",
    stack: "Next.js, Strava API",
  },
];

export const tools = [
  "Node.js", "TypeScript", "Express", "Next.js", "React", "Tailwind CSS", "PostgreSQL",
  "Supabase", "Prisma", "JWT auth", "AI agents with Claude", "GitHub Actions", "C# and Godot",
  "Proxmox", "Cloudflare Pages",
];
