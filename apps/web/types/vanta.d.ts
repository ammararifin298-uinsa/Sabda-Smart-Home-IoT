declare module "vanta/dist/vanta.net.min" {
  const vantaNet: (options: Record<string, unknown>) => { destroy?: () => void };
  export default vantaNet;
}
