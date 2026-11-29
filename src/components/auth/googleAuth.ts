// TypeScript resolves this fallback; Metro selects googleAuth.native.ts or
// googleAuth.web.ts at runtime based on the target platform.
export { signInWithGoogleAccount } from "./googleAuth.native";
