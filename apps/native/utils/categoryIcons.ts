import { Icons } from "@/components/Icons";

export function getCategoryIcon(categoryName: string | null | undefined): string {
  if (!categoryName) {
    return Icons.other;
  }
  switch (categoryName.toLowerCase()) {
    case "fruit":
      return Icons.fruit;
    case "herb":
      return Icons.herb;
    case "honey":
      return Icons.honey;
    case "nutrient":
      return Icons.nutrient;
    case "spice":
      return Icons.spice;
    case "yeast":
      return Icons.yeast;
    case "other":
      return Icons.other;
    default:
      return "question-mark";
  }
}
