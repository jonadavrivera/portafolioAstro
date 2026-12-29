export interface TechItem {
  name: string;
  icon?: string;
  kind?: "react" | "text";
}

export interface TechGroup {
  id: string;
  title: string;
  items: TechItem[];
}

export const techGroups: TechGroup[] = [
  {
    id: "frontend",
    title: "Front-End",
    items: [
      { name: "HTML 5", icon: "/assets/images/iconos/HTML5.svg" },
      { name: "CSS 3", icon: "/assets/images/iconos/CSS3.svg" },
      { name: "JavaScript", icon: "/assets/images/iconos/JavaScript.svg" },
      { name: "TypeScript", icon: "/assets/images/iconos/TypeScript.svg" },
      { name: "React", kind: "react" },
      { name: "Vite", icon: "/assets/images/iconos/Vite.js.svg" },
      { name: "Livewire", icon: "/assets/images/iconos/Livewire.svg" },
      { name: "jQuery", icon: "/assets/images/iconos/jQuery.svg" },
    ],
  },
  {
    id: "backend",
    title: "Back-End",
    items: [
      { name: "PHP", icon: "/assets/images/iconos/PHP.svg" },
      { name: "Laravel", icon: "/assets/images/iconos/Laravel.svg" },
      { name: "Dart", icon: "/assets/images/iconos/Dart.svg" },
      { name: "Node.js", icon: "/assets/images/iconos/nodejs.svg" },
      { name: "Flutter", icon: "/assets/images/iconos/Flutter.svg" },
      { name: "Kotlin", icon: "/assets/images/iconos/Kotlin.svg" },
      { name: "SwiftUI", icon: "/assets/images/iconos/swiftui.svg" },
    ],
  },
  {
    id: "data",
    title: "Datos y pruebas",
    items: [
      { name: "MySQL", icon: "/assets/images/iconos/MySQL.svg" },
      { name: "PostgreSQL", icon: "/assets/images/iconos/PostgresSQL.svg" },
      { name: "MongoDB", icon: "/assets/images/iconos/MongoDB.svg" },
      { name: "PHPUnit", icon: "/assets/images/iconos/phpunit.svg" },
      { name: "Pest", icon: "/assets/images/iconos/Pest.svg" },
      { name: "Jest", icon: "/assets/images/iconos/Jest.svg" },
    ],
  },
  {
    id: "tools",
    title: "Tools y APIs",
    items: [
      { name: "Git", icon: "/assets/images/iconos/Git.svg" },
      { name: "Docker", icon: "/assets/images/iconos/Docker.svg" },
      { name: "AWS", icon: "/assets/images/iconos/AWS.svg" },
      { name: "Ajax", icon: "/assets/images/iconos/ajax.webp" },
      { name: "JWT", icon: "/assets/images/iconos/jwt.svg" },
      { name: "VPS", icon: "/assets/images/iconos/vpn.svg" },
      { name: "REST", icon: "/assets/images/iconos/rest-api-icon.svg" },
      { name: "GraphQL", icon: "/assets/images/iconos/GraphQL.svg" },
      { name: "Agile", icon: "/assets/images/iconos/agile.png" },
    ],
  },
];
