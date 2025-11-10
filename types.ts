export enum AppTab {
  TEXT_TO_IMAGE = 'Text-to-Image',
  IMAGE_EDITING = 'Image Editing',
  PRODUCT_MOCKUPS = 'Product Mockups',
  COMPOSITION = 'Composition',
  REFINEMENT = 'Refinement',
  VISUAL_QNA = 'Visual Q&A',
}

export interface ImageData {
  url: string;
  alt: string;
}

export interface ImageFile {
  base64: string;
  mimeType: string;
  name: string;
}