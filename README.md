# Private Arisan — shielded group savings, made easy

**BNB Chain Privacy Hackathon · AnomaPay track ($10,000) · "Onchain Privacy Made Easy"**

Arisan is Indonesia's rotating group savings circle: every member contributes
each round, one member takes the pot, and the cycle repeats until everyone has
received it once. It runs on trust and a notebook. Put it on a public chain
naively and everyone can see who paid whom, how much each person holds, and
which wallet belongs to which neighbour.

Private Arisan keeps the fairness public and the money private:

- **Commit–reveal draw.** Before each round the group publishes a SHA-256
  commitment of (secret + eligible members). The winner is fixed by that hash
  but invisible until reveal; anyone can recompute it and prove the draw was
  not rigged.
- **Aliases only.** Members are display aliases. Wallet addresses, emails and
  phone numbers are redacted automatically if pasted in by mistake
  (`src/core.js: redact`).
- **Shielded settlement via AnomaPay.** The pot is sent to the winner's
  AnomaPay payment link on BNB Smart Chain. Inside AnomaPay's shielded pool,
  sender, recipient and amount are not linkable on-chain; deposits and
  withdrawals at the edges remain visible, and we say so plainly in the app.
- **Public receipt, private finances.** The shareable receipt contains
  aliases and commitments only — no per-member amounts, no addresses.

## Run it

```bash
node test.mjs                 # logic + redaction tests
python3 -m http.server 8000   # then open http://localhost:8000
```

The demo is fully offline: no wallet, no keys, no network calls. The live
settlement step links out to [anomapay.app](https://anomapay.app/), where the
shielded transfer itself happens.

## What is real, what is roadmap

Real today: group setup, alias redaction, commit–reveal draw with
verification, public receipt, plain-language privacy explainer.
Roadmap: in-app AnomaPay SDK settlement (`@anomaorg/anoma-app-sdk`),
multi-round scheduling with reminders, selective disclosure for group admins
(prove the pot was paid without revealing balances).

## Why this fits the track

AnomaPay's brief asks to make onchain privacy "easier to use or understand",
and explicitly welcomes LLM-assisted projects. Private Arisan is a familiar
social savings ritual explained in plain words, with the privacy boundary
drawn honestly: what is hidden, what is verifiable, what stays visible at the
deposit/withdrawal edges.

Built with AI assistance; code executed and tested locally. Payout identity:
Kevin Saputra (plinsid).
