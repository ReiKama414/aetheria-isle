import { Matrix4, Quaternion, Vector3 } from "three";
/** Camera forward is -Z, unlike an ordinary Object3D's +Z lookAt convention. */
export function viewQuaternion(from: Vector3, to: Vector3) {
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().lookAt(from, to, new Vector3(0, 1, 0)),
  );
}
