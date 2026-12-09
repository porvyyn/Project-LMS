"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isTeacher = void 0;
const isTeacher = (userId) => {
    const teacherId = process.env.TEACHER_ID || process.env.NEXT_PUBLIC_TEACHER_ID;
    return Boolean(userId && teacherId && userId === teacherId);
};
exports.isTeacher = isTeacher;
//# sourceMappingURL=teacher.js.map