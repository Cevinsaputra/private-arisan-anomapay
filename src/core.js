// Private Arisan core — pure logic, no network, no wallet, no keys.
// Privacy model: members are aliases, amounts stay local, the draw is
// commit-reveal so nobody can rig who wins a round.

export function redact(text) {
  return String(text)
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[EMAIL]")
    .replace(/\b0x[a-fA-F0-9]{40}\b/g, "[WALLET]")
    .replace(/(\+?62|0)8\d{7,12}\b/g, "[PHONE]")
    .replace(/\b(?:sk|api[_-]?key|bearer)[-_ ]?[A-Za-z0-9]{12,}\b/gi, "[SECRET]");
}

export async function sha256Hex(input) {
  const data = new TextEncoder().encode(input);
  if (globalThis.crypto?.subtle) {
    const buf = await globalThis.crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  const { createHash } = await import("node:crypto");
  return createHash("sha256").update(input).digest("hex");
}

export function createGroup({ name, members, contribution, token = "USDT" }) {
  const aliases = [...new Set(members.map((m) => String(m).trim()).filter(Boolean))];
  if (aliases.length < 3) throw new Error("Arisan needs at least 3 members");
  if (!(contribution > 0)) throw new Error("Contribution must be positive");
  return {
    name: redact(name || "Private Arisan"),
    members: aliases.map((alias, i) => ({ id: `member-${i + 1}`, alias: redact(alias) })),
    contribution,
    token,
    rounds: [],
    paidOut: [],
  };
}

// Commit: hash of (secret + member order) published before the draw.
// Reveal: anyone can recompute and check the winner was not swapped.
export async function commitDraw(group, secret) {
  const eligible = group.members.filter((m) => !group.paidOut.includes(m.id));
  if (!eligible.length) throw new Error("All members have received the pot");
  const payload = `${secret}|${eligible.map((m) => m.id).join(",")}|round-${group.rounds.length + 1}`;
  return { commitment: await sha256Hex(payload), eligibleIds: eligible.map((m) => m.id) };
}

export async function revealDraw(group, secret, commitment) {
  const { commitment: check, eligibleIds } = await commitDraw(group, secret);
  if (check !== commitment) throw new Error("Reveal does not match commitment");
  const idx = parseInt(commitment.slice(0, 8), 16) % eligibleIds.length;
  const winner = group.members.find((m) => m.id === eligibleIds[idx]);
  const pot = group.contribution * group.members.length;
  const round = {
    round: group.rounds.length + 1,
    winnerAlias: winner.alias,
    pot,
    token: group.token,
    commitment,
    // What the public sees if this round settles via a shielded payment:
    publicView: "Shielded transfer settled. Sender, recipient and amount are not linkable on-chain.",
  };
  group.rounds.push(round);
  group.paidOut.push(winner.id);
  return round;
}

export function publicReceipt(group) {
  // Safe to share: aliases + commitments only, no amounts per member,
  // no wallet addresses, no contact details.
  return {
    group: group.name,
    members: group.members.map((m) => m.alias),
    rounds: group.rounds.map((r) => ({
      round: r.round,
      winner: r.winnerAlias,
      commitment: r.commitment,
      publicView: r.publicView,
    })),
    settlement: "AnomaPay shielded transfer on BNB Smart Chain (payment link, not a public wallet address)",
  };
}

export function privacyExplainer() {
  return [
    { step: "1. Shield", plain: "Each member deposits their contribution into AnomaPay's shielded pool. The deposit is visible, the balance after it is not." },
    { step: "2. Commit", plain: "The group publishes a hash commitment for this round's draw. Nobody can change the winner afterwards." },
    { step: "3. Draw", plain: "The secret is revealed, anyone can verify the winner, and the pot is sent as a shielded transfer to the winner's payment link." },
    { step: "4. What stays private", plain: "Who paid whom, how much each person holds, and the link between a member and their wallet. What stays verifiable: the draw was fair and the pot was paid." },
  ];
}
