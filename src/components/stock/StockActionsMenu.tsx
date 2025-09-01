import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  MoreHorizontal, 
  Plus, 
  TrendingDown, 
  History,
  Edit
} from 'lucide-react';

interface StockActionsMenuProps {
  product: {
    id: string;
    name: string;
    stock_quantity?: number;
  };
  onStockEntry: () => void;
  onStockExit: () => void;
  onViewHistory: () => void;
  onEdit?: () => void;
}

export function StockActionsMenu({
  product,
  onStockEntry,
  onStockExit,
  onViewHistory,
  onEdit
}: StockActionsMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
          <MoreHorizontal className="h-4 w-4" />
          <span className="sr-only">Ouvrir le menu</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={onStockEntry}>
          <Plus className="mr-2 h-4 w-4" />
          Entrée de stock
        </DropdownMenuItem>
        
        <DropdownMenuItem 
          onClick={onStockExit}
          disabled={(product.stock_quantity || 0) === 0}
        >
          <TrendingDown className="mr-2 h-4 w-4" />
          Sortie de stock
        </DropdownMenuItem>
        
        <DropdownMenuItem onClick={onViewHistory}>
          <History className="mr-2 h-4 w-4" />
          Voir l'historique
        </DropdownMenuItem>
        
        {onEdit && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onEdit}>
              <Edit className="mr-2 h-4 w-4" />
              Modifier le produit
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}