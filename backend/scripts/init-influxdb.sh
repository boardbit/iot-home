#!/bin/bash

# InfluxDB 初始化脚本
# 用于验证和初始化 InfluxDB 配置

set -e

echo "🚀 开始初始化 InfluxDB..."

# 等待 InfluxDB 启动
echo "⏳ 等待 InfluxDB 启动..."
sleep 5

# 检查 InfluxDB 是否响应
echo "🔍 检查 InfluxDB 健康状态..."
if ! docker exec iot-home-influxdb influx ping > /dev/null 2>&1; then
    echo "❌ InfluxDB 未响应,请检查服务状态"
    exit 1
fi
echo "✅ InfluxDB 服务正常运行"

# 检查 bucket 是否存在
echo "🔍 检查 Bucket 'temperature_data'..."
if docker exec iot-home-influxdb influx bucket list --name temperature_data --org iot-home > /dev/null 2>&1; then
    echo "✅ Bucket 'temperature_data' 已存在"
else
    echo "⚠️  Bucket 未找到,尝试创建..."
    docker exec iot-home-influxdb influx bucket create \
        --name temperature_data \
        --org iot-home \
        --retention 365d
    echo "✅ Bucket 'temperature_data' 创建成功"
fi

# 列出所有 buckets
echo ""
echo "📊 当前的 Buckets 列表:"
docker exec iot-home-influxdb influx bucket list --org iot-home

# 显示组织信息
echo ""
echo "🏢 组织信息:"
docker exec iot-home-influxdb influx org list

echo ""
echo "🎉 InfluxDB 初始化完成!"
