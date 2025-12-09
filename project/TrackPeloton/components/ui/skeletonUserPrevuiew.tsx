import { View } from 'react-native';
import { Skeleton } from './skeleton';

export function SkeletonPreview() {
  return (
    <View className="flex flex-row items-center justify-evenly gap-4 pt-4">
      <Skeleton className="h-12 w-12 rounded-full bg-slate-300" />
      <View className="gap-2">
        <Skeleton className="h-4 w-[250px] bg-slate-300" />
        <Skeleton className="h-4 w-[200px] bg-slate-300" />
      </View>
    </View>
  );
}
