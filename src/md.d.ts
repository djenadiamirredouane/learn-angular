// Files ending in .md are imported as text (see "loader" in angular.json).
declare module '*.md' {
  const content: string;
  export default content;
}
