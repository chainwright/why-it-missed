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

export interface WimButton {
  obj: SceneObject;
  button: Button;
  label: Text;
}

/** A w x h cm UI Kit button named `name` under `parent`, with a light text label drawn at `labelOrder`. */
export function makeWimButton(parent: SceneObject, name: string, label: string, w: number, h: number,
  textSizePerCm: number, labelOrder: number, onPress: () => void, onReady: () => void): WimButton {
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
  b.onInitialized.add(() => {
    // UI Kit builds the button's own visuals on initialise. Give them one fixed draw order, just under the label:
    // left to the engine's sort, the plate was drawn before the lane's wood on some buttons and after it on others
    // (first Setup still, session 8: three of six buttons had a dark plate, three had none).
    setVisualOrder(o, labelOrder - 1, to);
    onReady();
  });
  return { obj: o, button: b, label: t };
}
