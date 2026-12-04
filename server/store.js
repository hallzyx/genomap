import { createHash, randomBytes, randomUUID } from "node:crypto";

const token = (size) => randomBytes(size).toString("base64url");
const timestamp = () => new Date().toISOString();
export const sha256Hex = (value) => createHash("sha256").update(value).digest("hex");

export const KIND_LIST = ["attendance", "winner", "staff", "speaker"];

function proofFor({ id, kind, title, eventDate, organizer, learnerName, issuedAt, nonce }) {
  return ["genomap.record.v2", id, kind, title, eventDate, organizer, learnerName, issuedAt, nonce];
}

function presentCredential({ nonce, ...row }) {
  return {
    ...row,
    proof: proofFor({ ...row, nonce }),
    status: row.hash ? "confirmed" : "unanchored",
  };
}

function addColumn(db, table, column, definition) {
  const present = db.prepare(`PRAGMA table_info(${table})`).all().some((row) => row.name === column);
  if (!present) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}

export function createStore(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS pilot_profile (
      userId TEXT PRIMARY KEY REFERENCES "user"(id),
      moderator INTEGER NOT NULL DEFAULT 0 CHECK(moderator IN (0, 1)),
      organizerStatus TEXT NOT NULL DEFAULT 'none' CHECK(organizerStatus IN ('none','pending','approved')),
      organizerName TEXT,
      requestedAt TEXT,
      code TEXT NOT NULL UNIQUE,
      address TEXT,
      shareToken TEXT UNIQUE
    );
    CREATE TABLE IF NOT EXISTS pilot_event (
      id TEXT PRIMARY KEY,
      ownerId TEXT NOT NULL REFERENCES pilot_profile(userId),
      title TEXT NOT NULL,
      eventDate TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS pilot_credential (
      id TEXT PRIMARY KEY,
      eventId TEXT NOT NULL REFERENCES pilot_event(id),
      learnerId TEXT NOT NULL REFERENCES pilot_profile(userId),
      issuerId TEXT NOT NULL REFERENCES pilot_profile(userId),
      title TEXT NOT NULL,
      eventDate TEXT NOT NULL,
      organizer TEXT NOT NULL,
      learnerName TEXT NOT NULL,
      issuedAt TEXT NOT NULL,
      nonce TEXT NOT NULL,
      commitment TEXT NOT NULL UNIQUE,
      hash TEXT,
      contractId TEXT
    );
  `);
  // Perks are perks Genomap only computes from marks you already hold. Nothing here touches the chain.
  db.exec(`
    CREATE TABLE IF NOT EXISTS pilot_perk (
      id TEXT PRIMARY KEY,
      ownerId TEXT NOT NULL REFERENCES pilot_profile(userId),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      rules TEXT NOT NULL,
      claimLimit INTEGER,
      active INTEGER NOT NULL DEFAULT 1,
      createdAt TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS pilot_perk_claim (
      perkId TEXT NOT NULL REFERENCES pilot_perk(id),
      userId TEXT NOT NULL REFERENCES pilot_profile(userId),
      code TEXT NOT NULL,
      claimedAt TEXT NOT NULL,
      PRIMARY KEY (perkId, userId)
    );
  `);
  // Columns added after the first pilot database shipped.
  addColumn(db, "pilot_profile", "username", "TEXT");
  addColumn(db, "pilot_profile", "addressLinkedAt", "TEXT");
  addColumn(db, "pilot_profile", "chainOrganizer", "INTEGER NOT NULL DEFAULT 0");
  addColumn(db, "pilot_profile", "organizerLink", "TEXT");
  addColumn(db, "pilot_profile", "organizerNote", "TEXT");
  addColumn(db, "pilot_profile", "recruiter", "INTEGER NOT NULL DEFAULT 0");
  addColumn(db, "pilot_event", "format", "TEXT");
  addColumn(db, "pilot_event", "checkinOpen", "INTEGER NOT NULL DEFAULT 1");
  addColumn(db, "pilot_credential", "kind", "TEXT NOT NULL DEFAULT 'attendance'");
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS pilot_profile_username ON pilot_profile(lower(username)) WHERE username IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS pilot_profile_address ON pilot_profile(address) WHERE address IS NOT NULL;
    DROP INDEX IF EXISTS pilot_credential_event_learner;
    CREATE UNIQUE INDEX IF NOT EXISTS pilot_credential_event_learner_kind ON pilot_credential(eventId, learnerId, kind);
  `);

  const get = (sql, ...values) => db.prepare(sql).get(...values);
  const all = (sql, ...values) => db.prepare(sql).all(...values);
  const write = (sql, ...values) => db.prepare(sql).run(...values);
  // eventFormat is shown to every role (it is not part of the proof): it explains why a perk may not count a mark.
  const credentialFields = `id,kind,title,eventDate,organizer,learnerName,issuedAt,nonce,commitment,hash,contractId,
    (SELECT format FROM pilot_event WHERE pilot_event.id=pilot_credential.eventId) AS eventFormat`;

  const store = {
    findUser(email) {
      return get('SELECT id FROM "user" WHERE lower(email) = ?', email);
    },
    profile(id) {
      write("INSERT INTO pilot_profile (userId,code) VALUES (?,?) ON CONFLICT(userId) DO NOTHING",
        id, randomBytes(8).toString("hex").toUpperCase());
      const row = get(`SELECT moderator,recruiter,organizerStatus,organizerName,code,username,address,addressLinkedAt,shareToken
        FROM pilot_profile WHERE userId=?`, id);
      const { moderator, recruiter, ...profile } = row;
      return {
        ...profile,
        recruiter: recruiter === 1,
        role: moderator ? "moderator" : profile.organizerStatus === "approved" ? "organizer" : "learner",
      };
    },
    setRecruiter(id, enabled) {
      write("UPDATE pilot_profile SET recruiter=? WHERE userId=? AND moderator=0", Number(enabled), id);
      return store.profile(id);
    },
    // Read-only views for agents. None of them ever returns an email or a private profile.
    searchPublic(text, kind, limit) {
      const like = text ? `%${text.replace(/[\\%_]/g, "\\$&")}%` : null;
      return all(`SELECT u.name,p.username,p.address AS wallet,
          (SELECT COUNT(*) FROM pilot_credential c WHERE c.learnerId=p.userId) AS marks,
          (SELECT COUNT(*) FROM pilot_credential c WHERE c.learnerId=p.userId AND c.hash IS NOT NULL) AS onChain
        FROM pilot_profile p JOIN "user" u ON u.id=p.userId
        WHERE p.shareToken IS NOT NULL AND p.moderator=0
          AND (? IS NULL OR u.name LIKE ? ESCAPE '\\' OR p.username LIKE ? ESCAPE '\\')
          AND (? IS NULL OR EXISTS (SELECT 1 FROM pilot_credential c WHERE c.learnerId=p.userId AND c.kind=?))
        ORDER BY marks DESC,u.name LIMIT ?`, like, like, like, kind, kind, limit);
    },
    /** Events with how many marks each holds; one organizer's, or everyone's when ownerId is null. */
    eventSummaries(ownerId) {
      return all(`SELECT e.id,e.title,e.eventDate,p.organizerName AS organizer,
          (SELECT COUNT(*) FROM pilot_credential c WHERE c.eventId=e.id) AS marks,
          (SELECT COUNT(*) FROM pilot_credential c WHERE c.eventId=e.id AND c.hash IS NOT NULL) AS onChain
        FROM pilot_event e JOIN pilot_profile p ON p.userId=e.ownerId
        WHERE (? IS NULL OR e.ownerId=?) ORDER BY e.eventDate DESC,e.id`, ownerId, ownerId);
    },
    eventOwner(id) {
      return get("SELECT ownerId FROM pilot_event WHERE id=?", id)?.ownerId ?? null;
    },
    eventMarks(eventId) {
      return all(`SELECT kind,learnerName,issuedAt,hash FROM pilot_credential WHERE eventId=? ORDER BY issuedAt,id`, eventId)
        .map(({ hash, ...row }) => ({ ...row, status: hash ? "confirmed" : "unanchored", transactionHash: hash }));
    },
    organizers() {
      return all(`SELECT p.organizerName AS name,p.organizerStatus AS status,p.organizerLink AS link,p.requestedAt,u.name AS person,u.email
        FROM pilot_profile p JOIN "user" u ON u.id=p.userId WHERE p.organizerStatus!='none' ORDER BY p.requestedAt`);
    },
    stats() {
      const n = (sql) => get(sql).n;
      return {
        accounts: n("SELECT COUNT(*) AS n FROM pilot_profile WHERE moderator=0"),
        publicProfiles: n("SELECT COUNT(*) AS n FROM pilot_profile WHERE shareToken IS NOT NULL AND moderator=0"),
        walletsLinked: n("SELECT COUNT(*) AS n FROM pilot_profile WHERE address IS NOT NULL"),
        organizers: n("SELECT COUNT(*) AS n FROM pilot_profile WHERE organizerStatus='approved'"),
        pendingOrganizers: n("SELECT COUNT(*) AS n FROM pilot_profile WHERE organizerStatus='pending'"),
        recruiters: n("SELECT COUNT(*) AS n FROM pilot_profile WHERE recruiter=1"),
        events: n("SELECT COUNT(*) AS n FROM pilot_event"),
        marks: n("SELECT COUNT(*) AS n FROM pilot_credential"),
        marksOnChain: n("SELECT COUNT(*) AS n FROM pilot_credential WHERE hash IS NOT NULL"),
      };
    },
    // ---- Perks ------------------------------------------------------------------------------
    /** How many of a person's marks satisfy one rule {count, kind?, format?, onChain?}. */
    ruleProgress(userId, rule) {
      return get(`SELECT COUNT(*) AS n FROM pilot_credential c JOIN pilot_event e ON e.id=c.eventId
        WHERE c.learnerId=? AND (? IS NULL OR c.kind=?) AND (? IS NULL OR e.format=?)
          AND (? = 0 OR c.hash IS NOT NULL)`,
      userId, rule.kind ?? null, rule.kind ?? null, rule.format ?? null, rule.format ?? null, Number(Boolean(rule.onChain))).n;
    },
    createPerk(ownerId, { title, description, rules, claimLimit }) {
      const row = { id: randomUUID(), title, description, rules, claimLimit: claimLimit ?? null, active: true, createdAt: timestamp() };
      write("INSERT INTO pilot_perk (id,ownerId,title,description,rules,claimLimit,createdAt) VALUES (?,?,?,?,?,?,?)",
        row.id, ownerId, title, description, JSON.stringify(rules), row.claimLimit, row.createdAt);
      return row;
    },
    /** Active perks with who offers them and how many are left; optionally one owner's, archived included. */
    perks({ ownerId = null, all: includeArchived = false } = {}) {
      return all(`SELECT k.id,k.title,k.description,k.rules,k.claimLimit,k.active,k.createdAt,k.ownerId,p.organizerName AS organizer,
          (SELECT COUNT(*) FROM pilot_perk_claim q WHERE q.perkId=k.id) AS claimed
        FROM pilot_perk k JOIN pilot_profile p ON p.userId=k.ownerId
        WHERE (? IS NULL OR k.ownerId=?) AND (? = 1 OR k.active=1) ORDER BY k.createdAt DESC,k.id`,
      ownerId, ownerId, Number(includeArchived))
        .map(({ rules, active, ...row }) => ({ ...row, rules: JSON.parse(rules), active: active === 1 }));
    },
    perk(id) {
      return store.perks({ all: true }).find((perk) => perk.id === id) ?? null;
    },
    archivePerk(id, ownerId) {
      return write("UPDATE pilot_perk SET active=0 WHERE id=? AND (? IS NULL OR ownerId=?)", id, ownerId, ownerId).changes === 1;
    },
    perkClaim(perkId, userId) {
      return get("SELECT code,claimedAt FROM pilot_perk_claim WHERE perkId=? AND userId=?", perkId, userId) ?? null;
    },
    claimPerk(perkId, userId) {
      const code = randomBytes(5).toString("hex").toUpperCase();
      const inserted = write("INSERT INTO pilot_perk_claim (perkId,userId,code,claimedAt) VALUES (?,?,?,?) ON CONFLICT DO NOTHING",
        perkId, userId, code, timestamp()).changes === 1;
      return inserted ? { code } : null;
    },
    perkClaims(perkId) {
      return all(`SELECT u.name,q.code,q.claimedAt FROM pilot_perk_claim q JOIN "user" u ON u.id=q.userId
        WHERE q.perkId=? ORDER BY q.claimedAt`, perkId);
    },
    grantModerator(id) {
      store.profile(id);
      write("UPDATE pilot_profile SET moderator=1 WHERE userId=?", id);
    },
    requestOrganizer(id, name, link = null, note = null) {
      return write(`UPDATE pilot_profile SET organizerName=?,organizerLink=?,organizerNote=?,requestedAt=?,organizerStatus='pending'
        WHERE userId=? AND organizerStatus='none' AND moderator=0`, name, link, note, timestamp(), id).changes === 1;
    },
    /** Pending organizer requests, with what the moderator needs to review them out of the app. */
    requests() {
      return all(`SELECT p.userId AS id,p.organizerName AS name,p.organizerLink AS link,p.organizerNote AS note,
        p.requestedAt,u.name AS person,u.email FROM pilot_profile p JOIN "user" u ON u.id=p.userId
        WHERE p.organizerStatus='pending' ORDER BY p.requestedAt`);
    },
    approve(id) {
      return write(`UPDATE pilot_profile SET organizerStatus='approved'
        WHERE userId=? AND organizerStatus='pending'`, id).changes === 1;
    },
    organizerRegistered(id) {
      return get("SELECT chainOrganizer FROM pilot_profile WHERE userId=?", id)?.chainOrganizer === 1;
    },
    markOrganizerRegistered(id) {
      write("UPDATE pilot_profile SET chainOrganizer=1 WHERE userId=?", id);
    },
    listEvents(ownerId) {
      return all("SELECT id,title,eventDate,format,checkinOpen,createdAt FROM pilot_event WHERE ownerId=? ORDER BY eventDate DESC,id", ownerId)
        .map(({ checkinOpen, ...row }) => ({ ...row, checkinOpen: checkinOpen === 1 }));
    },
    createEvent(ownerId, title, eventDate, format = null) {
      const row = { id: randomUUID(), title, eventDate, format, checkinOpen: true, createdAt: timestamp() };
      write("INSERT INTO pilot_event (id,ownerId,title,eventDate,format,createdAt) VALUES (?,?,?,?,?,?)",
        row.id, ownerId, title, eventDate, format, row.createdAt);
      return row;
    },
    ownedEvent(ownerId, id) {
      const row = get("SELECT id,title,eventDate,format,checkinOpen FROM pilot_event WHERE id=? AND ownerId=?", id, ownerId);
      return row && { ...row, checkinOpen: row.checkinOpen === 1 };
    },
    /** Closed events refuse new marks. The owner can reopen them. */
    setCheckin(ownerId, id, open) {
      return write("UPDATE pilot_event SET checkinOpen=? WHERE id=? AND ownerId=?", Number(open), id, ownerId).changes === 1;
    },
    learnerForUsername(username) {
      return get(`SELECT u.id,u.name FROM pilot_profile p JOIN "user" u ON p.userId=u.id
        WHERE lower(p.username)=lower(?) AND p.moderator=0`, username);
    },
    learnerForCode(code) {
      return get(`SELECT u.id,u.name FROM pilot_profile p JOIN "user" u ON p.userId=u.id
        WHERE p.code=? AND p.moderator=0`, code);
    },
    issue(issuerId, organizer, event, learner, kind = "attendance") {
      const row = {
        id: randomUUID(), kind, title: event.title, eventDate: event.eventDate, eventFormat: event.format ?? null, organizer,
        learnerName: learner.name, issuedAt: timestamp(), nonce: token(32),
        hash: null, contractId: null,
      };
      const commitment = sha256Hex(JSON.stringify(proofFor(row)));
      const inserted = write(`INSERT INTO pilot_credential
        (id,kind,eventId,learnerId,issuerId,title,eventDate,organizer,learnerName,issuedAt,nonce,commitment)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING`,
      row.id, kind, event.id, learner.id, issuerId, row.title, row.eventDate, row.organizer, row.learnerName,
      row.issuedAt, row.nonce, commitment).changes;
      return inserted ? { ...presentCredential({ ...row, commitment }), canAnchor: true } : null;
    },
    credentials(id, isOrganizer) {
      return all(`SELECT ${credentialFields},eventId,issuerId FROM pilot_credential
        WHERE learnerId=? OR (issuerId=? AND ?) ORDER BY issuedAt DESC,id`, id, id, Number(isOrganizer))
        .map(({ issuerId, ...row }) => ({ ...presentCredential(row), canAnchor: isOrganizer && issuerId === id }));
    },
    ownedCredential(issuerId, id) {
      const row = get(`SELECT ${credentialFields} FROM pilot_credential WHERE id=? AND issuerId=?`, id, issuerId);
      return row && { ...presentCredential(row), canAnchor: true };
    },
    /** Everything the chain needs to anchor one credential. */
    anchorContext(issuerId, id) {
      return get(`SELECT c.id,c.kind,c.title,c.eventDate,c.commitment,c.eventId,c.issuerId,p.address AS wallet
        FROM pilot_credential c JOIN pilot_profile p ON p.userId=c.learnerId
        WHERE c.id=? AND c.issuerId=?`, id, issuerId);
    },
    confirm(issuerId, id, hash, contractId) {
      write("UPDATE pilot_credential SET hash=?,contractId=? WHERE id=? AND issuerId=? AND hash IS NULL",
        hash, contractId, id, issuerId);
      return store.ownedCredential(issuerId, id);
    },
    /** The wallet is permanent: it can be linked once and never changed or removed. */
    linkAddress(id, address) {
      const linked = write(`UPDATE pilot_profile SET address=?,addressLinkedAt=?
        WHERE userId=? AND address IS NULL AND moderator=0`, address, timestamp(), id).changes === 1;
      return linked ? store.profile(id) : null;
    },
    addressOwner(address) {
      return get("SELECT userId FROM pilot_profile WHERE address=?", address)?.userId ?? null;
    },
    /** A public handle, chosen once. */
    claimUsername(id, username) {
      const claimed = write("UPDATE pilot_profile SET username=? WHERE userId=? AND username IS NULL", username, id).changes === 1;
      return claimed ? store.profile(id) : null;
    },
    usernameTaken(username) {
      return Boolean(get("SELECT 1 FROM pilot_profile WHERE lower(username)=lower(?)", username));
    },
    setSharing(id, enabled) {
      write("UPDATE pilot_profile SET shareToken=CASE WHEN ? THEN COALESCE(shareToken,?) ELSE NULL END WHERE userId=?",
        Number(enabled), token(24), id);
      return store.profile(id);
    },
    publicCard(whereSql, value) {
      const user = get(`SELECT u.id,u.name,p.username,p.address FROM pilot_profile p JOIN "user" u ON p.userId=u.id
        WHERE ${whereSql} AND p.shareToken IS NOT NULL AND p.moderator=0`, value);
      if (!user) return null;
      const credentials = all(`SELECT ${credentialFields} FROM pilot_credential
        WHERE learnerId=? ORDER BY eventDate DESC,id`, user.id).map(presentCredential);
      return { name: user.name, username: user.username, address: user.address, credentials };
    },
    publicProfile(shareToken) {
      return store.publicCard("p.shareToken=?", shareToken);
    },
    /** Validator lookup: a public username or a linked Stellar address. */
    validate(query) {
      return /^G[A-Z2-7]{55}$/.test(query)
        ? store.publicCard("p.address=?", query)
        : store.publicCard("lower(p.username)=lower(?)", query);
    },
  };
  return store;
}
