Feature: Accurate bsqlite description in the Blood guide
  This feature states that bsqlite is a partial SQLite 3 reader, transaction engine and WAL writer.

  Scenario: The Markdown guide no longer calls bsqlite a SQLite implementation
    Given fix-blood-bsqlite-description: the site is built
    Then fix-blood-bsqlite-description: "dist/blood.md" contains "partial SQLite 3 reader, transaction engine and WAL writer written in Blood"
    And fix-blood-bsqlite-description: "dist/blood.md" does not contain "a SQLite implementation written in Blood"

  Scenario: The HTML page and the agent copy carry the corrected description
    Given fix-blood-bsqlite-description: the site is built
    Then fix-blood-bsqlite-description: "dist/blood/index.html" contains "partial SQLite 3 reader, transaction engine and WAL writer written in Blood"
    And fix-blood-bsqlite-description: "dist/agent-content/blood.md" contains "partial SQLite 3 reader, transaction engine and WAL writer written in Blood"
    And fix-blood-bsqlite-description: "dist/blood/index.html" does not contain "a SQLite implementation written in Blood"
    And fix-blood-bsqlite-description: apart from the note in parentheses after "<code>bsqlite</code>", "src/design/blood.html" still has the SHA-256 "df147a0a626cca687d2314685bc4763861a87ad66c41ac44f0d12a30b092135a"
