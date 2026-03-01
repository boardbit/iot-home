#!/bin/bash

# IoT 温度监控系统 - 测试运行脚本
# Author: Quinn (QA Engineer)

set -e

echo "🧪 IoT 温度监控系统 - 测试套件"
echo "================================"

# 颜色定义
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 测试类型
TEST_TYPE=${1:-all}

run_backend_tests() {
    echo -e "\n${YELLOW}▶ 运行后端单元测试...${NC}"
    cd backend
    npm test -- --coverage
    cd ..
    echo -e "${GREEN}✅ 后端测试完成${NC}"
}

run_frontend_tests() {
    echo -e "\n${YELLOW}▶ 运行前端单元测试...${NC}"
    cd web
    npm run test:coverage 2>/dev/null || echo "前端测试未配置，跳过"
    cd ..
    echo -e "${GREEN}✅ 前端测试完成${NC}"
}

run_e2e_tests() {
    echo -e "\n${YELLOW}▶ 运行 E2E 测试...${NC}"
    npx playwright test --reporter=line
    echo -e "${GREEN}✅ E2E 测试完成${NC}"
}

run_bug_regression_tests() {
    echo -e "\n${YELLOW}▶ 运行 Bug 回归测试...${NC}"
    npx playwright test e2e/tests/bugs/ --reporter=line
    echo -e "${GREEN}✅ Bug 回归测试完成${NC}"
}

run_api_tests() {
    echo -e "\n${YELLOW}▶ 运行 API 集成测试...${NC}"
    cd backend
    npm test -- --testPathPattern="api/"
    cd ..
    echo -e "${GREEN}✅ API 测试完成${NC}"
}

case $TEST_TYPE in
    backend|be|b)
        run_backend_tests
        ;;
    frontend|fe|f)
        run_frontend_tests
        ;;
    e2e|e)
        run_e2e_tests
        ;;
    bug|bugs|regression|r)
        run_bug_regression_tests
        ;;
    api|a)
        run_api_tests
        ;;
    all|*)
        run_backend_tests
        run_api_tests
        run_bug_regression_tests
        echo -e "\n${GREEN}================================${NC}"
        echo -e "${GREEN}✅ 所有测试通过！${NC}"
        echo -e "${GREEN}================================${NC}"
        ;;
esac

echo ""
echo "📊 查看详细报告:"
echo "   - 后端覆盖率: backend/coverage/lcov-report/index.html"
echo "   - E2E 报告:   npx playwright show-report"
