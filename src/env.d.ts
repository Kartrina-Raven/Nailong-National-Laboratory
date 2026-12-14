declare module 'virtual:toys' {
  const toys: readonly import('./core/toys').PublishedToy[];
  export default toys;
}
