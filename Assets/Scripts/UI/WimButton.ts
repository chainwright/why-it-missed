// One place for the Lens's UI Kit buttons (the reveal's Again / next, Setup's
// six), so they share one look. Session 8 (visual pass): the SnapOS3 "Prism"
// style is a bevelled frosted-glass panel, which the plan rules out ("a lane,
// not an app: no gradients or frosted panels"); the buttons are now the flat
// outline style, light on the additive display. UI Kit still does the hover
// and press states (targets highlight when aimed at).

import { Button } from "SpectaclesUIKit.lspkg/Scripts/Components/Button/Button";

export const BUTTON_THEME = "SnapOS3";
export const BUTTON_SHAPE = "Rectangle";
export const BUTTON_STYLE = "Secondary";
/** Cap height of a button's label (cm). */
export const BUTTON_LABEL_CAP_CM = 1.8;
const LABEL_RGBA = [0.95, 0.95, 0.9, 1];

/** Set the render order of every mesh visual under `o` (not under `skip`). Returns how many were set. */
export function setVisualOrder(o: SceneObject, order: number, skip: SceneObject | null = null): number {
  let n = 0;
  if (o === skip) return 0;
  for (const c of o.getComponents("Component.RenderMeshVisual") as RenderMeshVisual[]) {
    c.setRenderOrder(order);
    n++;
  }
  for (let i = 0; i < o.getChildrenCount(); i++) n += setVisualOrder(o.getChild(i), order, skip);
  return n;
}

/** The Lens's own outline round each button: line width (cm) and colour (light, on the additive display). */
export const BUTTON_FRAME_LINE_CM = 0.3;
export const BUTTON_FRAME_SUFFIX = " Frame";
const FRAME_RGBA = [0.8, 0.8, 0.76, 1];

/** A hollow w x h rectangle with a `line` cm border, in the XY plane facing +z (position3 normal3 uv2). */
export function frameMesh(w: number, h: number, line: number): { verts: number[]; indices: number[] } {
  const verts: number[] = [], indices: number[] = [];
  const quad = (x0: number, y0: number, x1: number, y1: number): void => {
    const b = verts.length / 8;
    verts.push(x0, y0, 0, 0, 0, 1, 0, 0, x1, y0, 0, 0, 0, 1, 1, 0, x1, y1, 0, 0, 0, 1, 1, 1, x0, y1, 0, 0, 0, 1, 0, 1);
    indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  quad(-w / 2, h / 2 - line, w / 2, h / 2); // top
  quad(-w / 2, -h / 2, w / 2, -h / 2 + line); // bottom
  quad(-w / 2, -h / 2 + line, -w / 2 + line, h / 2 - line); // left
  quad(w / 2 - line, -h / 2 + line, w / 2, h / 2 - line); // right
  return { verts: verts, indices: indices };
}

export interface WimButton {
  obj: SceneObject;
  button: Button;
  label: Text;
  /** the Lens's own outline (UI Kit's outline alone was too faint over the lane's wood: day-7 stills 05 / 06) */
  frame: SceneObject;
}

/**
 * A w x h cm UI Kit button named `name` under `parent`, with a light text label drawn at `labelOrder` and a thin
 * light outline of the Lens's own (cloned from `base`, a plain unlit material) so the button reads over the wood.
 */
export function makeWimButton(parent: SceneObject, name: string, label: string, w: number, h: number,
  textSizePerCm: number, labelOrder: number, base: Material, onPress: () => void, onReady: () => void): WimButton {
  const o = global.scene.createSceneObject(name);
  o.setParent(parent);
  const b = o.createComponent(Button.getTypeName()) as Button;
  b.setVariant({ theme: BUTTON_THEME, shape: BUTTON_SHAPE, style: BUTTON_STYLE });
  b.size = new vec3(w, h, 1);
  b.setIsToggleable(false);
  b.onTriggerUp.add(onPress);
  const to = global.scene.createSceneObject(name + " Label");
  to.setParent(o);
  to.getTransform().setLocalPosition(new vec3(0, 0, 1.6));
  const t = to.createComponent("Component.Text") as Text;
  t.size = BUTTON_LABEL_CAP_CM * textSizePerCm;
  t.text = label;
  t.textFill.color = new vec4(LABEL_RGBA[0], LABEL_RGBA[1], LABEL_RGBA[2], 1);
  t.depthTest = false;
  t.horizontalAlignment = HorizontalAlignment.Center;
  t.verticalAlignment = VerticalAlignment.Center;
  t.horizontalOverflow = HorizontalOverflow.Overflow;
  t.layoutRect = Rect.create(-w / 2, w / 2, -h / 2, h / 2);
  t.setRenderOrder(labelOrder);
  const fo = global.scene.createSceneObject(name + BUTTON_FRAME_SUFFIX);
  fo.setParent(o);
  fo.getTransform().setLocalPosition(new vec3(0, 0, 1.5));
  const fr = fo.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
  const fd = frameMesh(w, h, BUTTON_FRAME_LINE_CM);
  const mb = new MeshBuilder([{ name: "position", components: 3 }, { name: "normal", components: 3, normalized: true }, { name: "texture0", components: 2 }]);
  mb.topology = MeshTopology.Triangles;
  mb.indexType = MeshIndexType.UInt16;
  mb.appendVerticesInterleaved(fd.verts);
  mb.appendIndices(fd.indices);
  mb.updateMesh();
  fr.mesh = mb.getMesh();
  const fm = base.clone();
  fm.mainPass.baseColor = new vec4(FRAME_RGBA[0], FRAME_RGBA[1], FRAME_RGBA[2], FRAME_RGBA[3]);
  fm.mainPass.twoSided = true;
  fm.mainPass.depthWrite = false;
  fm.mainPass.depthTest = false;
  fr.mainMaterial = fm;
  fr.setRenderOrder(labelOrder - 1);
  b.onInitialized.add(() => {
    // UI Kit builds the button's own visuals on initialise. Give them one fixed draw order, just under the label:
    // left to the engine's sort, the plate was drawn before the lane's wood on some buttons and after it on others
    // (first Setup still, session 8: three of six buttons had a dark plate, three had none).
    setVisualOrder(o, labelOrder - 1, to);
    onReady();
  });
  return { obj: o, button: b, label: t, frame: fo };
}
