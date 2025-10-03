
export interface StampStyle {
  id: string;
  name: string;
  thumbnailUrl: string;
  baseImageUrls: string[];
  prompt: string;
}

export interface StylizedResult extends StampStyle {
  imageUrl: string;
}