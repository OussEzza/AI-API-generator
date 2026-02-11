
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'react-hot-toast';

export const formatDate = (dateString: string | null) => {
  if (!dateString) return 'Never';
  try {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true });
  } catch {
    return 'Invalid date';
  }
};

export const copyToClipboard = async (text: string, label: string = 'Content') => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  } catch (err) {
    toast.error('Failed to copy to clipboard');
  }
};

export const maskToken = (token: string) => {
  if (!token) return '';
  return `${token.substring(0, 8)}****************`;
};
