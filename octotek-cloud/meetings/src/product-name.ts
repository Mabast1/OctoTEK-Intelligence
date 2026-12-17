// The product name lives in src/shared/branding/brand.json, shared with the desktop and phone apps.
import brand from '../../../src/shared/branding/brand.json'

/** The app's name with its trademark sign (Pintella™). */
export const PRODUCT_NAME: string = `${brand.productName}${brand.trademark ?? ''}`
