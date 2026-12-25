/** The bytes of one 3D model. On its own so another host can bring its own way of loading them. */
export const model = (name: string): Promise<ArrayBuffer> => fetch(`/world/${name}.glb`).then((r) => { if (!r.ok) throw new Error(name + " " + r.status); return r.arrayBuffer(); });
