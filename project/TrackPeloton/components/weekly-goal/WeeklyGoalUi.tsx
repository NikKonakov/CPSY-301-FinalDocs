/**
 * WeeklyGoalUi - Renders the full Weekly Goals user interface.
 *
 * This component displays:
 * - Weekly header with date range
 * - Weekly statistics summary (total goals, completed, avg progress)
 * - Quick-add preset goals
 * - List of all goals with progress bars and controls
 * - Add New Goal modal
 * - Edit Goal modal
 *
 * Uses logic/state from useWeeklyGoalLogic() to manage:
 * - Goal creation, editing, deletion
 * - Progress updates
 * - Modal visibility
 * - Stat calculation
 *
 * UI-only: contains no business logic.
 *
 * @component
 */

import type { WeeklyGoal } from '@/types/goalTypes';
import {
  MaterialCommunityIcons as Icon,
  MaterialCommunityIcons,
} from '@expo/vector-icons';
import React from 'react';
import {
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  getCurrentWeekRange,
  useWeeklyGoalLogic,
} from '@/components/weekly-goal/weeklyGoal';
import { useTheme } from '@/context/themeContext';
import { COLORS, PRESET_GOALS } from '@/mock/weeklyGoalData';

export default function WeeklyGoalUi() {
  console.log('[WeeklyGoalUi] Component function called');

  let hookResult;
  try {
    console.log('[WeeklyGoalUi] Calling useWeeklyGoalLogic...');
    hookResult = useWeeklyGoalLogic();
    console.log('[WeeklyGoalUi] useWeeklyGoalLogic returned successfully');
  } catch (error) {
    console.error('[WeeklyGoalUi] Error in useWeeklyGoalLogic:', error);
    throw error;
  }

  const {
    goals,
    stats,

    isAddModalVisible,
    isEditModalVisible,
    editingGoal,
    newGoal,

    setNewGoal,
    setIsAddModalVisible,
    setIsEditModalVisible,
    setEditingGoal,

    updateProgress,
    toggleCompletion,
    addGoal,
    openEditModal,
    updateGoal,
    deleteGoal,
    addPresetGoal,
  } = hookResult;

  console.log('[WeeklyGoalUi] Goals loaded:', goals?.length || 0);
  console.log('[WeeklyGoalUi] Stats:', JSON.stringify(stats));

  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const placeholderColor = isDark ? '#9CA3AF' : '#6B7280';

  console.log('[WeeklyGoalUi] Theme:', theme);
  console.log('[WeeklyGoalUi] About to return JSX');

  return (
    <ScrollView className={`flex-1 ${isDark ? 'bg-slate-950' : 'bg-gray-100'}`}>
      {/* Header */}
      <View
        className={`flex-row items-center justify-between border-b px-5 py-4 ${
          isDark ? 'border-slate-700 bg-slate-900' : 'border-gray-300 bg-white'
        }`}
      >
        <View>
          <Text
            className={`text-2xl font-bold ${
              isDark ? 'text-slate-50' : 'text-black'
            }`}
          >
            Weekly Goals
          </Text>
          <Text
            className={`mt-1 text-xs ${
              isDark ? 'text-slate-400' : 'text-gray-500'
            }`}
          >
            {getCurrentWeekRange()}
          </Text>
        </View>

        <TouchableOpacity
          className="h-12 w-12 items-center justify-center rounded-full bg-[#468189] shadow"
          onPress={() => setIsAddModalVisible(true)}
        >
          <Icon name="plus" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Weekly Stats Card */}
      <View
        className={`mx-4 my-4 rounded-2xl p-5 shadow-sm ${
          isDark ? 'bg-slate-900' : 'bg-white'
        }`}
      >
        <View className="mb-5 flex-row justify-around">
          <View className="items-center">
            <Icon name="target" size={28} color={COLORS.primary} />
            <Text
              className={`mt-2 text-xl font-bold ${
                isDark ? 'text-slate-50' : 'text-black'
              }`}
            >
              {stats.totalGoals}
            </Text>
            <Text
              className={`mt-1 text-xs ${
                isDark ? 'text-slate-400' : 'text-gray-500'
              }`}
            >
              Total Goals
            </Text>
          </View>

          <View className="items-center">
            <Icon name="check-circle" size={28} color={COLORS.green} />
            <Text
              className={`mt-2 text-xl font-bold ${
                isDark ? 'text-slate-50' : 'text-black'
              }`}
            >
              {stats.completedGoals}
            </Text>
            <Text
              className={`mt-1 text-xs ${
                isDark ? 'text-slate-400' : 'text-gray-500'
              }`}
            >
              Completed
            </Text>
          </View>

          <View className="items-center">
            <Icon name="chart-line" size={28} color={COLORS.orange} />
            <Text
              className={`mt-2 text-xl font-bold ${
                isDark ? 'text-slate-50' : 'text-black'
              }`}
            >
              {stats.averageProgress}%
            </Text>
            <Text
              className={`mt-1 text-xs ${
                isDark ? 'text-slate-400' : 'text-gray-500'
              }`}
            >
              Avg Progress
            </Text>
          </View>
        </View>

        <View
          className={`border-t pt-4 ${
            isDark ? 'border-slate-700' : 'border-gray-300'
          }`}
        >
          <View className="mb-2 flex-row items-center justify-between">
            <Text
              className={`text-sm font-semibold ${
                isDark ? 'text-slate-300' : 'text-gray-600'
              }`}
            >
              Overall Completion
            </Text>
            <Text className="text-lg font-bold text-[#468189]">
              {stats.overallProgress}%
            </Text>
          </View>

          <View
            className={`h-3 overflow-hidden rounded-full ${
              isDark ? 'bg-slate-800' : 'bg-gray-300'
            }`}
          >
            <View
              className="h-full rounded-full"
              style={{
                width: `${stats.overallProgress}%`,
                backgroundColor: COLORS.primary,
              }}
            />
          </View>
        </View>
      </View>

      {/* Quick Add */}
      {goals.length < 3 && (
        <View
          className={`mx-4 mb-4 rounded-2xl p-4 shadow-sm ${
            isDark ? 'bg-slate-900' : 'bg-white'
          }`}
        >
          <Text
            className={`mb-3 text-base font-semibold ${
              isDark ? 'text-slate-50' : 'text-black'
            }`}
          >
            Quick Add Goals
          </Text>

          <View className="flex-row justify-around">
            {PRESET_GOALS.map((preset) => (
              <TouchableOpacity
                key={preset.title}
                className={`min-w-[80px] items-center rounded-xl p-3 ${
                  isDark ? 'bg-slate-800' : 'bg-gray-100'
                }`}
                onPress={() => addPresetGoal(preset)}
              >
                <Icon
                  name={
                    preset.icon as keyof typeof MaterialCommunityIcons.glyphMap
                  }
                  size={24}
                  color={preset.color}
                />
                <Text
                  className={`mt-2 text-xs ${
                    isDark ? 'text-slate-300' : 'text-gray-600'
                  }`}
                >
                  {preset.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Goal List */}
      {goals.length === 0 ? (
        <View className="items-center px-10 py-16">
          <Icon name="target" size={80} color={COLORS.grayMedium} />
          <Text
            className={`mt-4 text-lg font-semibold ${
              isDark ? 'text-slate-400' : 'text-gray-500'
            }`}
          >
            No goals set yet
          </Text>
          <Text
            className={`mt-2 text-center text-sm ${
              isDark ? 'text-slate-500' : 'text-gray-400'
            }`}
          >
            Set your first goal to start tracking your progress
          </Text>
        </View>
      ) : (
        goals.map((goal, index) => {
          console.log(`[WeeklyGoalUi] Rendering goal ${index}:`, {
            id: goal.id,
            title: goal.title,
            current: goal.current,
            target: goal.target,
            unit: goal.unit,
            icon: goal.icon,
            color: goal.color,
          });

          const progress = Math.min((goal.current / goal.target) * 100, 100);
          const over = goal.current > goal.target;

          return (
            <View
              key={goal.id}
              className={`mx-4 mb-4 rounded-2xl p-4 shadow-sm ${
                isDark ? 'bg-slate-900' : 'bg-white'
              }`}
            >
              {/* Goal Header */}
              <View className="mb-4 flex-row items-center">
                <View
                  className="mr-3 h-12 w-12 items-center justify-center rounded-full"
                  style={{ backgroundColor: goal.color + '20' }}
                >
                  <Icon name={goal.icon} size={24} color={goal.color} />
                </View>

                <View className="flex-1">
                  <Text
                    className={`text-base font-semibold ${
                      isDark ? 'text-slate-50' : 'text-black'
                    }`}
                  >
                    {goal.title}
                  </Text>
                  <Text
                    className={`mt-1 text-xs ${
                      isDark ? 'text-slate-400' : 'text-gray-600'
                    }`}
                  >
                    Target: {String(goal.target)} {goal.unit || 'units'}
                  </Text>
                </View>

                {/* Buttons */}
                <View className="flex-row">
                  <TouchableOpacity
                    onPress={() => openEditModal(goal)}
                    className="p-2"
                  >
                    <Icon name="pencil" size={18} color={COLORS.grayText} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => deleteGoal(goal.id)}
                    className="p-2"
                  >
                    <Icon
                      name="trash-can-outline"
                      size={18}
                      color={COLORS.red}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Progress */}
              <View className="mb-4">
                <View className="mb-2 flex-row items-center justify-between">
                  <Text
                    className={`text-sm ${
                      isDark ? 'text-slate-300' : 'text-gray-600'
                    }`}
                  >
                    {String(goal.current)} / {String(goal.target)}{' '}
                    {goal.unit || 'units'}
                  </Text>

                  <Text
                    className="text-lg font-bold"
                    style={{
                      color: goal.completed ? COLORS.green : goal.color,
                    }}
                  >
                    {Math.round(progress)}%
                  </Text>
                </View>

                <View
                  className={`h-2.5 overflow-hidden rounded-full ${
                    isDark ? 'bg-slate-800' : 'bg-gray-300'
                  }`}
                >
                  <View
                    className="h-full rounded-full"
                    style={{
                      width: `${progress}%`,
                      backgroundColor: goal.completed
                        ? COLORS.green
                        : goal.color,
                    }}
                  />
                </View>

                {over && (
                  <Text className="mt-1 text-xs font-semibold text-green-600">
                    🎉 Over-achieved by{' '}
                    {String(
                      Math.round((goal.current || 0) - (goal.target || 0))
                    )}{' '}
                    {goal.unit || 'units'}!
                  </Text>
                )}
              </View>

              {/* Controls */}
              <View className="flex-row items-center space-x-3">
                {/* - */}
                <TouchableOpacity
                  className={`h-10 w-10 items-center justify-center rounded-full ${
                    isDark ? 'bg-slate-800' : 'bg-gray-200'
                  }`}
                  onPress={() => updateProgress(goal.id, goal.current - 1)}
                >
                  <Icon name="minus" size={20} color={goal.color} />
                </TouchableOpacity>

                {/* Input */}
                <TextInput
                  className={`h-10 w-16 rounded-lg border text-center text-base ${
                    isDark
                      ? 'border-slate-600 bg-slate-900 text-slate-100'
                      : 'border-gray-300 bg-white text-black'
                  }`}
                  keyboardType="numeric"
                  value={String(goal.current || 0)}
                  onChangeText={(t) =>
                    updateProgress(goal.id, parseFloat(t) || 0)
                  }
                />

                {/* + */}
                <TouchableOpacity
                  className={`h-10 w-10 items-center justify-center rounded-full ${
                    isDark ? 'bg-slate-800' : 'bg-gray-200'
                  }`}
                  onPress={() => updateProgress(goal.id, goal.current + 1)}
                >
                  <Icon name="plus" size={20} color={goal.color} />
                </TouchableOpacity>

                {/* Complete toggle */}
                <TouchableOpacity
                  className={`flex-1 flex-row items-center justify-center rounded-lg px-4 py-2 ${
                    isDark ? 'bg-slate-800' : 'bg-gray-200'
                  }`}
                  onPress={() => toggleCompletion(goal.id)}
                >
                  <Icon
                    name={
                      goal.completed
                        ? 'check-circle'
                        : 'checkbox-blank-circle-outline'
                    }
                    size={22}
                    color={goal.completed ? COLORS.green : COLORS.grayMedium}
                  />
                  <Text
                    className={`ml-2 text-sm font-semibold ${
                      goal.completed
                        ? 'text-green-600'
                        : isDark
                          ? 'text-slate-300'
                          : 'text-gray-600'
                    }`}
                  >
                    {goal.completed ? 'Completed' : 'Mark Complete'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })
      )}

      {/* ADD MODAL */}
      <Modal
        visible={isAddModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setIsAddModalVisible(false)}
      >
        <View className="flex-1 items-center justify-center bg-[rgba(0,0,0,0.5)]">
          <View
            className={`w-11/12 max-w-md rounded-2xl p-6 ${
              isDark ? 'bg-slate-900' : 'bg-white'
            }`}
          >
            <View className="mb-5 flex-row items-center justify-between">
              <Text
                className={`text-xl font-bold ${
                  isDark ? 'text-slate-50' : 'text-black'
                }`}
              >
                Add New Goal
              </Text>
              <TouchableOpacity
                onPress={() => setIsAddModalVisible(false)}
                className="p-1"
              >
                <Icon
                  name="close"
                  size={24}
                  color={isDark ? '#e5e7eb' : '#000'}
                />
              </TouchableOpacity>
            </View>

            <TextInput
              className={`mb-3 rounded-xl px-3 py-3 text-base ${
                isDark
                  ? 'bg-slate-800 text-slate-100'
                  : 'bg-gray-100 text-black'
              }`}
              placeholder="Goal Title"
              value={newGoal.title}
              onChangeText={(t) =>
                setNewGoal((prev) => ({ ...prev, title: t }))
              }
              placeholderTextColor={placeholderColor}
            />

            <TextInput
              className={`mb-3 rounded-xl px-3 py-3 text-base ${
                isDark
                  ? 'bg-slate-800 text-slate-100'
                  : 'bg-gray-100 text-black'
              }`}
              placeholder="Target Value"
              value={newGoal.target}
              onChangeText={(t) =>
                setNewGoal((prev) => ({ ...prev, target: t }))
              }
              keyboardType="numeric"
              placeholderTextColor={placeholderColor}
            />

            <TextInput
              className={`mb-3 rounded-xl px-3 py-3 text-base ${
                isDark
                  ? 'bg-slate-800 text-slate-100'
                  : 'bg-gray-100 text-black'
              }`}
              placeholder="Unit (km, hrs, sessions)"
              value={newGoal.unit}
              onChangeText={(t) => setNewGoal((prev) => ({ ...prev, unit: t }))}
              placeholderTextColor={placeholderColor}
            />

            <TouchableOpacity
              className="items-center rounded-xl bg-[#468189] py-3"
              onPress={addGoal}
            >
              <Text className="text-base font-semibold text-white">
                Add Goal
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* EDIT MODAL */}
      <Modal
        visible={isEditModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setIsEditModalVisible(false)}
      >
        <View className="flex-1 items-center justify-center bg-[rgba(0,0,0,0.5)]">
          <View
            className={`w-11/12 max-w-md rounded-2xl p-6 ${
              isDark ? 'bg-slate-900' : 'bg-white'
            }`}
          >
            <View className="mb-5 flex-row items-center justify-between">
              <Text
                className={`text-xl font-bold ${
                  isDark ? 'text-slate-50' : 'text-black'
                }`}
              >
                Edit Goal
              </Text>
              <TouchableOpacity
                onPress={() => setIsEditModalVisible(false)}
                className="p-1"
              >
                <Icon
                  name="close"
                  size={24}
                  color={isDark ? '#e5e7eb' : '#000'}
                />
              </TouchableOpacity>
            </View>

            {editingGoal && (
              <>
                <TextInput
                  className={`mb-3 rounded-xl px-3 py-3 text-base ${
                    isDark
                      ? 'bg-slate-800 text-slate-100'
                      : 'bg-gray-100 text-black'
                  }`}
                  placeholder="Goal Title"
                  value={editingGoal.title}
                  onChangeText={(txt) =>
                    setEditingGoal((prev: WeeklyGoal | null) =>
                      prev ? { ...prev, title: txt } : prev
                    )
                  }
                  placeholderTextColor={placeholderColor}
                />

                <TextInput
                  className={`mb-3 rounded-xl px-3 py-3 text-base ${
                    isDark
                      ? 'bg-slate-800 text-slate-100'
                      : 'bg-gray-100 text-black'
                  }`}
                  placeholder="Target Value"
                  value={editingGoal.target.toString()}
                  onChangeText={(txt) =>
                    setEditingGoal((prev) =>
                      prev ? { ...prev, target: parseFloat(txt) || 0 } : prev
                    )
                  }
                  keyboardType="numeric"
                  placeholderTextColor={placeholderColor}
                />

                <TouchableOpacity
                  className="items-center rounded-xl bg-[#468189] py-3"
                  onPress={updateGoal}
                >
                  <Text className="text-base font-semibold text-white">
                    Update Goal
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
