// ============================================
// Commitlint — Enforces conventional commit messages
// ============================================
// WHY: At companies like Google and Angular, every commit message
// follows a standard format. This makes it easy to:
// - Auto-generate changelogs
// - Understand what changed at a glance
// - Trigger different CI/CD actions based on commit type
//
// FORMAT: type(scope): description
//
// EXAMPLES:
//   feat(auth): add JWT token validation
//   fix(health): correct timeout calculation
//   docs(readme): add deployment instructions
//   security(deps): update express to patch CVE-2024-1234
//
// TYPES:
//   feat     = new feature
//   fix      = bug fix
//   docs     = documentation only
//   style    = formatting (no code change)
//   refactor = code restructuring (no feature/fix)
//   test     = adding tests
//   chore    = maintenance (deps, configs)
//   security = security-related changes
//   perf     = performance improvement
//   ci       = CI/CD pipeline changes

module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat',
        'fix',
        'docs',
        'style',
        'refactor',
        'test',
        'chore',
        'security',
        'perf',
        'ci',
        'revert',
      ],
    ],
    'subject-max-length': [2, 'always', 72],
    'body-max-line-length': [2, 'always', 100],
  },
};
