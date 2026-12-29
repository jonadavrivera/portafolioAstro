export interface NavItem {
  href: string;
  route: string;
  title: string;
  meta: string;
  thumb: "blue" | "emerald" | "amber" | "violet";
  icon: "projects" | "experience" | "stack" | "about" | "process" | "formation";
}

export interface SocialLink {
  href: string;
  route: string;
  label: string;
  icon: "github" | "linkedin";
}

export const navItems: NavItem[] = [
  {
    href: "#proyectos",
    route: "portfolio/projects",
    title: "Projects",
    meta: "./builds & case-studies",
    thumb: "blue",
    icon: "projects",
  },
  {
    href: "#experiencia",
    route: "portfolio/experience",
    title: "Experience",
    meta: "git log --timeline",
    thumb: "emerald",
    icon: "experience",
  },
  {
    href: "#tecnologias",
    route: "portfolio/stack",
    title: "Stack & Labs",
    meta: "package.json",
    thumb: "amber",
    icon: "stack",
  },
  {
    href: "#sobre-mi",
    route: "portfolio/about",
    title: "About",
    meta: "whoami.md",
    thumb: "violet",
    icon: "about",
  },
  {
    href: "#proceso",
    route: "portfolio/process",
    title: "Process",
    meta: "pipeline.sh",
    thumb: "blue",
    icon: "process",
  },
  {
    href: "#formacion",
    route: "portfolio/formation",
    title: "Formation",
    meta: "certs --orbit",
    thumb: "emerald",
    icon: "formation",
  },
];

export const socialLinks: SocialLink[] = [
  {
    href: "https://github.com/jonadavrivera",
    route: "github.com/jonadavrivera",
    label: "GitHub",
    icon: "github",
  },
  {
    href: "https://www.linkedin.com/in/jonathan-david-rivera-ord/",
    route: "linkedin.com/in/jonathan-david-rivera-ord",
    label: "LinkedIn",
    icon: "linkedin",
  },
];

export const contactNav = {
  route: "portfolio/contact",
  label: "Contact Us",
};
