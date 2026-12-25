import WorkspaceNav from "../WorkspaceNav";

export default function Header({
  eyebrow = "TENDER MANAGEMENT",
}) {
  return <WorkspaceNav eyebrow={eyebrow} />;
}
