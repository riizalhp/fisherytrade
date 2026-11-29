// Tailwind CSS 3.x. Merge these extensions after each app's existing values.
const roles = [
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "primary",
  "primary-foreground",
  "primary-hover",
  "primary-pressed",
  "secondary",
  "secondary-foreground",
  "muted",
  "muted-foreground",
  "accent",
  "accent-foreground",
  "destructive",
  "destructive-foreground",
  "border",
  "input",
  "ring",
  "success",
  "success-foreground",
  "warning",
  "warning-foreground",
  "info",
  "info-foreground"
]

module.exports = {
  colors: Object.fromEntries(roles.map(role => [role, `hsl(var(--${role}) / <alpha-value>)`])),
  borderRadius: { sm: 'calc(var(--radius) - 4px)', md: 'var(--radius)', lg: 'calc(var(--radius) + 4px)' },
}
