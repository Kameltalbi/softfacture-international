export const imageUrlToBase64 = async (url: string): Promise<string | null> => {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      process.env.NODE_ENV !== "production" && console.error('Erreur lors du fetch de l\'image:', response.statusText);
      return null;
    }
    
    const blob = await response.blob();
    
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve(reader.result as string);
      };
      reader.onerror = () => {
        process.env.NODE_ENV !== "production" && console.error('Erreur lors de la conversion en base64');
        resolve(null);
      };
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    process.env.NODE_ENV !== "production" && console.error('Erreur lors de la conversion de l\'image:', error);
    return null;
  }
};