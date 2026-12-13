import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto) {
    const { phone, password } = loginDto;

    // 1. Tìm người dùng theo số điện thoại
    const user = await this.prisma.user.findUnique({
      where: { phone },
      include: {
        schoolRoles: {
          include: {
            school: {
              select: { id: true, code: true, name: true, logoUrl: true, status: true },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Số điện thoại hoặc mật khẩu không chính xác');
    }

    // 2. Xác thực mật khẩu
    const isPasswordValid = await argon2.verify(user.passwordHash, password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Số điện thoại hoặc mật khẩu không chính xác');
    }

    if (!user.schoolRoles || user.schoolRoles.length === 0) {
      throw new BadRequestException('Tài khoản chưa được gán vai trò tại trường học nào');
    }

    // 3. Chọn vai trò mặc định (hoặc vai trò đầu tiên)
    const primaryRole = user.schoolRoles[0];

    const payload = {
      sub: user.id,
      phone: user.phone,
      fullName: user.fullName,
      schoolId: primaryRole.schoolId,
      role: primaryRole.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      success: true,
      statusCode: 200,
      message: 'Đăng nhập thành công',
      data: {
        accessToken,
        user: {
          id: user.id,
          phone: user.phone,
          fullName: user.fullName,
          avatarUrl: user.avatarUrl,
          currentRole: primaryRole.role,
          currentSchool: primaryRole.school,
          allRoles: user.schoolRoles.map((r) => ({
            role: r.role,
            school: r.school,
          })),
        },
      },
      timestamp: new Date().toISOString(),
    };
  }

  async getProfile(userId: string, schoolId?: string, activeRole?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        phone: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        gender: true,
        dateOfBirth: true,
        schoolRoles: {
          include: { school: true },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Không tìm thấy thông tin tài khoản');
    }

    const matchedRole =
      user.schoolRoles.find(
        (r) => (!schoolId || r.schoolId === schoolId) && (!activeRole || r.role === activeRole),
      ) ?? user.schoolRoles[0];

    const resolvedSchoolId = matchedRole?.schoolId;
    const resolvedRole = matchedRole?.role;

    const [currentAcademicYear, teacherProfile, studentProfile, parentRelations] =
      resolvedSchoolId
        ? await Promise.all([
            this.prisma.academicYear.findFirst({
              where: { schoolId: resolvedSchoolId },
              include: { semesters: { orderBy: { startDate: 'asc' } } },
              orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
            }),
            this.prisma.teacher.findFirst({
              where: { userId, schoolId: resolvedSchoolId },
              include: {
                homeroomClasses: { select: { id: true, name: true, gradeLevel: true, roomNumber: true } },
                assignments: {
                  include: {
                    class: { select: { id: true, name: true, gradeLevel: true } },
                    subject: { select: { id: true, name: true, code: true } },
                  },
                },
              },
            }),
            this.prisma.student.findFirst({
              where: { userId, schoolId: resolvedSchoolId },
              include: {
                classes: {
                  include: {
                    class: {
                      select: {
                        id: true,
                        name: true,
                        gradeLevel: true,
                        roomNumber: true,
                        homeroomTeacher: {
                          include: { user: { select: { id: true, fullName: true, phone: true } } },
                        },
                      },
                    },
                  },
                },
              },
            }),
            this.prisma.parentStudentRelation.findMany({
              where: { parentId: userId, student: { schoolId: resolvedSchoolId } },
              include: {
                student: {
                  include: {
                    classes: {
                      include: {
                        class: {
                          select: {
                            id: true,
                            name: true,
                            gradeLevel: true,
                            roomNumber: true,
                            homeroomTeacher: {
                              include: { user: { select: { id: true, fullName: true, phone: true } } },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            }),
          ])
        : [null, null, null, []];

    return {
      success: true,
      statusCode: 200,
      message: 'Lấy thông tin tài khoản thành công',
      data: {
        ...user,
        currentRole: resolvedRole ?? null,
        currentSchool: matchedRole?.school ?? null,
        currentAcademicYear,
        teacherProfile: teacherProfile
          ? {
              id: teacherProfile.id,
              teacherCode: teacherProfile.teacherCode,
              specialtySubject: teacherProfile.specialtySubject,
              qualification: teacherProfile.qualification,
              homeroomClasses: teacherProfile.homeroomClasses,
              assignments: teacherProfile.assignments,
            }
          : null,
        studentProfile: studentProfile
          ? {
              id: studentProfile.id,
              studentCode: studentProfile.studentCode,
              fullName: studentProfile.fullName,
              currentClass: studentProfile.classes[0]?.class ?? null,
            }
          : null,
        children: parentRelations.map((r) => ({
          id: r.student.id,
          studentCode: r.student.studentCode,
          fullName: r.student.fullName,
          relationship: r.relationship,
          currentClass: r.student.classes[0]?.class ?? null,
        })),
      },
      timestamp: new Date().toISOString(),
    };
  }
}
