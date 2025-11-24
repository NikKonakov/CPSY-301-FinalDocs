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

import React from "react";
import type {WeeklyGoal} from "@/types/goalTypes";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
} from "react-native";

import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { PRESET_GOALS, COLORS } from "@/mock/weeklyGoalData";
import {
  useWeeklyGoalLogic,
  getCurrentWeekRange,
} from "@/components/weekly-goal/weeklyGoal";

export default function WeeklyGoalUi() {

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
  } = useWeeklyGoalLogic();

  return (
    <ScrollView className="flex-1 bg-gray-100">

      {/* Header */}
      <View className="flex-row justify-between items-center px-5 py-4 bg-white border-b border-gray-300">
        <View>
          <Text className="text-2xl font-bold text-black">Weekly Goals</Text>
          <Text className="text-xs text-gray-500 mt-1">
            {getCurrentWeekRange()}
          </Text>
        </View>

        <TouchableOpacity
          className="w-12 h-12 rounded-full justify-center items-center shadow bg-[#468189]"
          onPress={() => setIsAddModalVisible(true)}
        >
          <Icon name="plus" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Weekly Stats Card */}
      <View className="mx-4 my-4 p-5 rounded-2xl shadow-sm bg-white">

        <View className="flex-row justify-around mb-5">
          <View className="items-center">
            <Icon name="target" size={28} color={COLORS.primary} />
            <Text className="text-xl font-bold text-black mt-2">{stats.totalGoals}</Text>
            <Text className="text-xs text-gray-500 mt-1">Total Goals</Text>
          </View>

          <View className="items-center">
            <Icon name="check-circle" size={28} color={COLORS.green} />
            <Text className="text-xl font-bold text-black mt-2">{stats.completedGoals}</Text>
            <Text className="text-xs text-gray-500 mt-1">Completed</Text>
          </View>

          <View className="items-center">
            <Icon name="chart-line" size={28} color={COLORS.orange} />
            <Text className="text-xl font-bold text-black mt-2">{stats.averageProgress}%</Text>
            <Text className="text-xs text-gray-500 mt-1">Avg Progress</Text>
          </View>
        </View>

        <View className="pt-4 border-t border-gray-300">

          <View className="flex-row justify-between items-center mb-2">
            <Text className="text-sm font-semibold text-gray-600">Overall Completion</Text>
            <Text className="text-lg font-bold text-[#468189]">{stats.overallProgress}%</Text>
          </View>

          <View className="h-3 bg-gray-300 rounded-full overflow-hidden">
            <View
              className="h-full rounded-full"
              style={{ width: `${stats.overallProgress}%`, backgroundColor: COLORS.primary }}
            />
          </View>

        </View>

      </View>

      {/* Quick Add */}
      {goals.length < 3 && (
        <View className="mx-4 mb-4 p-4 rounded-2xl shadow-sm bg-white">
          <Text className="text-base font-semibold text-black mb-3">
            Quick Add Goals
          </Text>

          <View className="flex-row justify-around">

            {PRESET_GOALS.map((preset) => (
              <TouchableOpacity
                key={preset.title}
                className="items-center p-3 rounded-xl min-w-[80px] bg-gray-100"
                onPress={() => addPresetGoal(preset)}
              >
                <Icon name={preset.icon as keyof typeof MaterialCommunityIcons.glyphMap} size={24} color={preset.color} />
                <Text className="text-xs text-gray-600 mt-2">{preset.label}</Text>
              </TouchableOpacity>
            ))}

          </View>
        </View>
      )}

      {/* Goal List */}
      {goals.length === 0 ? (
        <View className="items-center px-10 py-16">
          <Icon name="target" size={80} color={COLORS.grayMedium} />
          <Text className="text-lg font-semibold text-gray-500 mt-4">
            No goals set yet
          </Text>
          <Text className="text-sm text-center text-gray-400 mt-2">
            Set your first goal to start tracking your progress
          </Text>
        </View>
      ) : (
        goals.map((goal) => {
          const progress = Math.min((goal.current / goal.target) * 100, 100);
          const over = goal.current > goal.target;

          return (
            <View
              key={goal.id}
              className="mx-4 mb-4 p-4 rounded-2xl shadow-sm bg-white"
            >
              {/* Goal Header */}
              <View className="flex-row items-center mb-4">
                <View
                  className="w-12 h-12 rounded-full justify-center items-center mr-3"
                  style={{ backgroundColor: goal.color + "20" }}
                >
                  <Icon name={goal.icon} size={24} color={goal.color} />
                </View>

                <View className="flex-1">
                  <Text className="text-base font-semibold text-black">
                    {goal.title}
                  </Text>
                  <Text className="text-xs text-gray-600 mt-1">
                    Target: {goal.target} {goal.unit}
                  </Text>
                </View>

                {/* Buttons */}
                <View className="flex-row">
                  <TouchableOpacity onPress={() => openEditModal(goal)} className="p-2">
                    <Icon name="pencil" size={18} color={COLORS.grayText} />
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => deleteGoal(goal.id)} className="p-2">
                    <Icon name="trash-can-outline" size={18} color={COLORS.red} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Progress */}
              <View className="mb-4">

                <View className="flex-row justify-between items-center mb-2">
                  <Text className="text-sm text-gray-600">
                    {goal.current} / {goal.target} {goal.unit}
                  </Text>

                  <Text
                    className={`text-lg font-bold ${
                      goal.completed ? "text-green-600" : ""
                    }`}
                    style={{ color: goal.completed ? COLORS.green : goal.color }}
                  >
                    {Math.round(progress)}%
                  </Text>
                </View>

                <View className="h-2.5 bg-gray-300 rounded-full overflow-hidden">
                  <View
                    className="h-full rounded-full"
                    style={{
                      width: `${progress}%`,
                      backgroundColor: goal.completed ? COLORS.green : goal.color,
                    }}
                  />
                </View>

                {over && (
                  <Text className="text-xs text-green-600 mt-1 font-semibold">
                    🎉 Over-achieved by {Math.round(goal.current - goal.target)} {goal.unit}!
                  </Text>
                )}

              </View>

              {/* Controls */}
              <View className="flex-row items-center space-x-3">

                {/* - */}
                <TouchableOpacity
                  className="w-10 h-10 bg-gray-200 rounded-full justify-center items-center"
                  onPress={() => updateProgress(goal.id, goal.current - 1)}
                >
                  <Icon name="minus" size={20} color={goal.color} />
                </TouchableOpacity>

                {/* Input */}
                <TextInput
                  className="w-16 h-10 border border-gray-300 rounded-lg text-center text-base text-black"
                  keyboardType="numeric"
                  value={goal.current.toString()}
                  onChangeText={(t) =>
                    updateProgress(goal.id, parseFloat(t) || 0)
                  }
                />

                {/* + */}
                <TouchableOpacity
                  className="w-10 h-10 bg-gray-200 rounded-full justify-center items-center"
                  onPress={() => updateProgress(goal.id, goal.current + 1)}
                >
                  <Icon name="plus" size={20} color={goal.color} />
                </TouchableOpacity>

                {/* Complete toggle */}
                <TouchableOpacity
                  className="flex-1 flex-row items-center justify-center rounded-lg px-4 py-2 bg-gray-200"
                  onPress={() => toggleCompletion(goal.id)}
                >
                  <Icon
                    name={
                      goal.completed
                        ? "check-circle"
                        : "checkbox-blank-circle-outline"
                    }
                    size={22}
                    color={goal.completed ? COLORS.green : COLORS.grayMedium}
                  />
                  <Text
                    className={`text-sm font-semibold ml-2 ${
                      goal.completed ? "text-green-600" : "text-gray-600"
                    }`}
                  >
                    {goal.completed ? "Completed" : "Mark Complete"}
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
        <View className="flex-1 justify-center items-center bg-[rgba(0,0,0,0.5)]">
          <View className="w-11/12 max-w-md rounded-2xl p-6 bg-white">

            <View className="flex-row justify-between items-center mb-5">
              <Text className="text-xl font-bold text-black">Add New Goal</Text>
              <TouchableOpacity onPress={() => setIsAddModalVisible(false)} className="p-1">
                <Icon name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            <TextInput
              className="rounded-xl px-3 py-3 mb-3 bg-gray-100 text-base text-black"
              placeholder="Goal Title"
              value={newGoal.title}
              onChangeText={(t) => setNewGoal((prev) => ({ ...prev, title: t }))}
            />

            <TextInput
              className="rounded-xl px-3 py-3 mb-3 bg-gray-100 text-base text-black"
              placeholder="Target Value"
              value={newGoal.target}
              onChangeText={(t) => setNewGoal((prev) => ({ ...prev, target: t }))}
              keyboardType="numeric"
            />

            <TextInput
              className="rounded-xl px-3 py-3 mb-3 bg-gray-100 text-base text-black"
              placeholder="Unit (km, hrs, sessions)"
              value={newGoal.unit}
              onChangeText={(t) => setNewGoal((prev) => ({ ...prev, unit: t }))}
            />

            <TouchableOpacity
              className="rounded-xl py-3 items-center bg-[#468189]"
              onPress={addGoal}
            >
              <Text className="text-base font-semibold text-white">Add Goal</Text>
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
        <View className="flex-1 justify-center items-center bg-[rgba(0,0,0,0.5)]">
          <View className="w-11/12 max-w-md rounded-2xl p-6 bg-white">

            <View className="flex-row justify-between items-center mb-5">
              <Text className="text-xl font-bold text-black">Edit Goal</Text>
              <TouchableOpacity onPress={() => setIsEditModalVisible(false)} className="p-1">
                <Icon name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            {editingGoal && (
              <>
                <TextInput
  className="rounded-xl px-3 py-3 mb-3 bg-gray-100 text-base text-black"
  placeholder="Goal Title"
  value={editingGoal.title}
  onChangeText={(txt) =>
    setEditingGoal((prev: WeeklyGoal | null) =>
      prev ? { ...prev, title: txt } : prev
    )
  }
/>


                <TextInput
                  className="rounded-xl px-3 py-3 mb-3 bg-gray-100 text-base text-black"
                  placeholder="Target Value"
                  value={editingGoal.target.toString()}
                  onChangeText={(txt) =>
                    setEditingGoal((prev) =>
                      prev ? { ...prev, target: parseFloat(txt) || 0 } : prev
                    )
                  }
                  keyboardType="numeric"
                />

                <TouchableOpacity
                  className="rounded-xl py-3 items-center bg-[#468189]"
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
