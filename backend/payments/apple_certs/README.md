# Apple root certificates

Place Apple's **root** CA certificates here (DER-encoded, `*.cer`). They are used
by `payments/apple.py` to verify the signature on StoreKit 2 signed transactions
and App Store Server Notifications V2.

Download from <https://www.apple.com/certificateauthority/>:

- `AppleRootCA-G3.cer` (required — current IAP signing chain)
- `AppleRootCA-G2.cer` (optional, older chain)

Override the location with the `APPLE_ROOT_CERT_DIR` env var. The directory is
read at first verification and cached for the process lifetime.

> These are public Apple certificates, safe to commit. Do **not** put your App
> Store Server API private key (`.p8`) here — that goes in `APPLE_IAP_PRIVATE_KEY`.
