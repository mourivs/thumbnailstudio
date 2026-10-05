import {WIDTH,HEIGHT,loadImage} from './renderer';

// Local face detection (MediaPipe BlazeFace, short-range). Runs in the browser; the image never leaves the device.
// Coordinates are in scene space (WIDTH × HEIGHT), using the same "fit" placement as the renderer.
export interface FaceBox{x:number;y:number;width:number;height:number;score:number}
type Detector=import('@mediapipe/tasks-vision').FaceDetector;
let detector:Promise<Detector>|null=null;

function load():Promise<Detector>{
 detector??=(async()=>{
  const {FaceDetector,FilesetResolver}=await import('@mediapipe/tasks-vision');
  const files=await FilesetResolver.forVisionTasks('/vendor/mediapipe/wasm');
  return FaceDetector.createFromOptions(files,{
   baseOptions:{modelAssetPath:'/vendor/mediapipe/blaze_face_short_range.tflite',delegate:'CPU'},
   runningMode:'IMAGE',minDetectionConfidence:0.5,
  });
 })().catch(e=>{detector=null;throw e});
 return detector;
}

export async function detectFaces(src:string):Promise<FaceBox[]>{
 const [image,model]=await Promise.all([loadImage(src),load()]);
 const canvas=document.createElement('canvas');canvas.width=WIDTH;canvas.height=HEIGHT;
 const ctx=canvas.getContext('2d')!;
 const scale=Math.min(WIDTH/image.width,HEIGHT/image.height),w=image.width*scale,h=image.height*scale;
 ctx.drawImage(image,(WIDTH-w)/2,(HEIGHT-h)/2,w,h);
 return model.detect(canvas).detections.flatMap(d=>{
  const b=d.boundingBox;if(!b)return [];
  return [{x:b.originX,y:b.originY,width:b.width,height:b.height,score:d.categories[0]?.score??0}];
 });
}

// Protection shape: the detected box is tight on the face, so widen it to cover forehead, hair and chin.
export function faceProtection(box:FaceBox){
 const cx=box.x+box.width/2,cy=box.y+box.height*0.42;
 return {cx,cy,rx:box.width*0.78,ry:box.height*0.95};
}
