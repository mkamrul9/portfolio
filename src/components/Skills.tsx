const groups = [
  { title: "Interfaces", items: "React · Next.js · TypeScript · React Native" },
  { title: "Systems", items: "Node.js · PostgreSQL · Prisma · WebSockets" },
  {
    title: "Practice",
    items: "Git · Docker · APIs · Authentication · Testing",
  },
];
export default function Skills() {
  return (
    <div id="skills" className="skill-strip">
      {groups.map((group) => (
        <div key={group.title}>
          <span>{group.title}</span>
          <p>{group.items}</p>
        </div>
      ))}
    </div>
  );
}
