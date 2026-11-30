// Link a phone wallet by scanning a QR (WalletConnect v2, Stellar namespace). The library is loaded
// on demand so it never weighs on the first page. Only the public address and one throwaway
// transaction signature ever leave the phone; a secret key is never involved.
const PASSPHRASES = {
  pubnet: "Public Global Stellar Network ; September 2015",
  testnet: "Test SDF Network ; September 2015",
};

/**
 * Open a pairing and return the URI to draw as a QR plus a promise for the approved session.
 * `cancel()` drops the pairing if the person closes the QR.
 */
export async function startQrPairing(projectId) {
  // The relay can refuse us silently (for example when the device clock is off by minutes), so
  // never wait forever for the pairing to open.
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(Object.assign(new Error("unreachable"), { code: "wallet_unreachable" })), 20_000);
  });
  try { return await Promise.race([openPairing(projectId), timeout]); } finally { clearTimeout(timer); }
}

async function openPairing(projectId) {
  const { default: SignClient } = await import("@walletconnect/sign-client");
  const client = await SignClient.init({
    projectId,
    metadata: { name: "Genomap", description: "Your verified trail of events", url: window.location.origin, icons: [] },
  });
  const { uri, approval } = await client.connect({
    optionalNamespaces: {
      stellar: {
        chains: ["stellar:pubnet", "stellar:testnet"],
        methods: ["stellar_signXDR"],
        events: [],
      },
    },
  });
  let cancelled = false;
  const session = approval().then((approved) => {
    const [, chain, address] = approved.namespaces.stellar?.accounts?.[0]?.split(":") ?? [];
    const passphrase = PASSPHRASES[chain];
    if (!address || !passphrase) {
      client.disconnect({ topic: approved.topic, reason: { code: 6000, message: "Unsupported network" } }).catch(() => {});
      throw Object.assign(new Error("unsupported"), { code: "wallet_unsupported" });
    }
    return {
      address,
      passphrase,
      /** Ask the phone to sign the proof transaction; resolves with the signed XDR. */
      async sign(xdr) {
        try {
          const result = await client.request({
            topic: approved.topic, chainId: `stellar:${chain}`,
            request: { method: "stellar_signXDR", params: { xdr } },
          });
          const signed = result?.signedXDR ?? result?.signedXdr;
          if (!signed) throw new Error("empty");
          return signed;
        } catch {
          throw Object.assign(new Error("rejected"), { code: "wallet_rejected" });
        }
      },
      close: () => client.disconnect({ topic: approved.topic, reason: { code: 6000, message: "Done" } }).catch(() => {}),
    };
  }).catch((failure) => {
    throw cancelled ? Object.assign(new Error("cancelled"), { code: "cancelled" })
      : failure.code ? failure : Object.assign(new Error("rejected"), { code: "wallet_rejected" });
  });
  return { uri, session, cancel() { cancelled = true; client.core.pairing.pairings.getAll().forEach((p) => client.core.pairing.disconnect({ topic: p.topic }).catch(() => {})); } };
}
