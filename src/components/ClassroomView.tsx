import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CurriculumNode, SubjectId, UserAccount } from '../../packages/domain/types';
import { SUBJECT_CATALOG, loadSubjectCurriculum } from '../../packages/domain/subjects';
import {
  buildClassroomInviteUrl,
  ClassroomAssignment,
  ClassroomLookupResult,
  ClassroomMemberRow,
  ClassroomSubmission,
  ClassroomSummary,
  ClassroomService,
  CustomQuestion,
} from '../services/classroomService';
import { formatPresenceStatus, isUserOnlineNow, useOnlineUserIds } from '../lib/presence';
import { useI18n } from '../i18nContext';
import { AlertBanner, Button, Field, ModalShell, PageLoader, UserAvatar } from './ui';
import { MathText } from './MathText';
import {
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  FileText,
  Flame,
  GraduationCap,
  Link2,
  Plus,
  RefreshCw,
  Send,
  Star,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';

interface ClassroomViewProps {
  currentAccount: UserAccount | null;
  pendingInviteCode: string | null;
  onClearPendingInvite: () => void;
  onOpenAuth: () => void;
  onStartCurriculumNode: (node: CurriculumNode) => void;
}

export const ClassroomView: React.FC<ClassroomViewProps> = ({
  currentAccount,
  pendingInviteCode,
  onClearPendingInvite,
  onOpenAuth,
  onStartCurriculumNode,
}) => {
  const { language } = useI18n();
  const isEn = language === 'en';
  const liveOnlineIds = useOnlineUserIds(Boolean(currentAccount));

  const [classrooms, setClassrooms] = useState<ClassroomSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{ type: 'error' | 'success'; msg: string } | null>(null);

  // Join by link/code
  const [joinInput, setJoinInput] = useState('');
  const [lookupResult, setLookupResult] = useState<ClassroomLookupResult | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [joining, setJoining] = useState(false);

  // Create classroom modal
  const [showCreateClass, setShowCreateClass] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSubject, setNewSubject] = useState<SubjectId>('informatics');
  const [newGrade, setNewGrade] = useState<number>(7);
  const [newDesc, setNewDesc] = useState('');
  const [creatingClass, setCreatingClass] = useState(false);

  // Edit classroom modal
  const [showEditClass, setShowEditClass] = useState(false);
  const [editName, setEditName] = useState('');
  const [editSubject, setEditSubject] = useState<SubjectId>('informatics');
  const [editGrade, setEditGrade] = useState<number>(7);
  const [editDesc, setEditDesc] = useState('');
  const [savingEditClass, setSavingEditClass] = useState(false);

  // Action busy states
  const [busyToggleLink, setBusyToggleLink] = useState(false);
  const [busyRegenLink, setBusyRegenLink] = useState(false);
  const [busyDisband, setBusyDisband] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);
  const [busyGradeId, setBusyGradeId] = useState<string | null>(null);

  // Selected classroom detail
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [classTab, setClassTab] = useState<'assignments' | 'progress' | 'members'>('assignments');
  const [members, setMembers] = useState<ClassroomMemberRow[]>([]);
  const [assignments, setAssignments] = useState<ClassroomAssignment[]>([]);
  const [mySubmissions, setMySubmissions] = useState<Record<string, ClassroomSubmission>>({});
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Create assignment modal (Teacher)
  const [showCreateAssign, setShowCreateAssign] = useState(false);
  const [assignType, setAssignType] = useState<'curriculum' | 'custom' | 'exam-bank'>('custom');
  const [assignTitle, setAssignTitle] = useState('');
  const [assignInstructions, setAssignInstructions] = useState('');
  const [assignDueAt, setAssignDueAt] = useState('');
  const [assignMaxPoints, setAssignMaxPoints] = useState(10);
  const [curriculumSubject, setCurriculumSubject] = useState<SubjectId>('informatics');
  const [curriculumNodes, setCurriculumNodes] = useState<CurriculumNode[]>([]);
  const [bankGradeFilter, setBankGradeFilter] = useState<number | 'all'>('all');
  const [selectedNodeId, setSelectedNodeId] = useState('');
  const [customQuestions, setCustomQuestions] = useState<CustomQuestion[]>([]);
  const [savingAssign, setSavingAssign] = useState(false);

  // Student solving / submitting custom assignment
  const [activeAssign, setActiveAssign] = useState<ClassroomAssignment | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [selectedOpts, setSelectedOpts] = useState<Record<string, number>>({});
  const [submittingWork, setSubmittingWork] = useState(false);

  // Teacher viewing & grading submissions
  const [gradingAssign, setGradingAssign] = useState<ClassroomAssignment | null>(null);
  const [submissions, setSubmissions] = useState<ClassroomSubmission[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, { score: string; feedback: string }>>({});

  const isTeacherAccount = currentAccount?.role === 'teacher';

  const selectedClass = useMemo(
    () => classrooms.find((c) => c.id === selectedClassId) || null,
    [classrooms, selectedClassId]
  );

  const loadClassrooms = useCallback(async () => {
    if (!currentAccount) {
      setClassrooms([]);
      return;
    }
    setLoading(true);
    const res = await ClassroomService.listMyClassrooms(currentAccount.id);
    if (res.error) setAlert({ type: 'error', msg: res.error });
    setClassrooms(res.data);
    setLoading(false);
  }, [currentAccount]);

  useEffect(() => {
    loadClassrooms();
  }, [loadClassrooms]);

  // Handle ?class=<code> from URL
  useEffect(() => {
    if (!pendingInviteCode || !currentAccount) return;
    setJoinInput(pendingInviteCode);
    setLookingUp(true);
    ClassroomService.lookupByCode(pendingInviteCode)
      .then((res) => {
        if (res.error) setAlert({ type: 'error', msg: res.error });
        else if (res.data) setLookupResult(res.data);
      })
      .finally(() => setLookingUp(false));
  }, [pendingInviteCode, currentAccount]);

  const loadClassDetail = useCallback(async (cls: ClassroomSummary) => {
    if (!currentAccount) return;
    if (cls.myRole !== 'teacher' && cls.myRole !== 'approved') {
      setMembers([]);
      setAssignments([]);
      return;
    }
    setLoadingDetail(true);
    const [mRes, aRes] = await Promise.all([
      ClassroomService.listMembers(cls.id),
      ClassroomService.listAssignments(cls.id),
    ]);
    if (mRes.error) setAlert({ type: 'error', msg: mRes.error });
    if (aRes.error) setAlert({ type: 'error', msg: aRes.error });
    setMembers(mRes.data);
    setAssignments(aRes.data);
    if (cls.myRole === 'approved' && aRes.data.length > 0) {
      const subs = await ClassroomService.listMySubmissions(
        currentAccount.id,
        aRes.data.map((a) => a.id)
      );
      setMySubmissions(subs);
    }
    setLoadingDetail(false);
  }, [currentAccount]);

  useEffect(() => {
    if (selectedClass) {
      loadClassDetail(selectedClass);
    }
  }, [selectedClass, loadClassDetail]);

  // Load curriculum nodes when creating a curriculum assignment
  useEffect(() => {
    if (!showCreateAssign) return;
    loadSubjectCurriculum(curriculumSubject)
      .then((cur) => {
        setCurriculumNodes(cur.nodes);
        if (cur.nodes.length > 0 && !cur.nodes.some((n) => n.id === selectedNodeId)) {
          setSelectedNodeId(cur.nodes[0].id);
        }
      })
      .catch(() => {});
  }, [showCreateAssign, curriculumSubject, selectedNodeId]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinInput.trim()) return;
    setLookingUp(true);
    setAlert(null);
    const res = await ClassroomService.lookupByCode(joinInput);
    setLookingUp(false);
    if (res.error) {
      setAlert({ type: 'error', msg: res.error });
      return;
    }
    if (!res.data?.found) {
      setLookupResult({ found: false });
      setAlert({ type: 'error', msg: isEn ? 'Classroom not found.' : 'Không tìm thấy lớp học với đường link hoặc mã này.' });
      return;
    }
    setLookupResult(res.data);
  };

  const handleRequestJoin = async () => {
    if (!joinInput.trim()) return;
    setJoining(true);
    setAlert(null);
    const res = await ClassroomService.requestJoin(joinInput);
    setJoining(false);
    if (res.error) {
      setAlert({ type: 'error', msg: res.error });
      return;
    }
    setAlert({
      type: 'success',
      msg:
        res.status === 'approved' || res.status === 'teacher'
          ? isEn ? 'You are already in this classroom.' : 'Bạn đã ở trong lớp học này.'
          : isEn ? 'Join request sent! Waiting for teacher approval.' : 'Đã gửi yêu cầu tham gia! Vui lòng chờ giáo viên phê duyệt.',
    });
    setLookupResult(null);
    setJoinInput('');
    onClearPendingInvite();
    await loadClassrooms();
  };

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAccount || !newName.trim()) return;
    setCreatingClass(true);
    const res = await ClassroomService.createClassroom({
      teacherId: currentAccount.id,
      name: newName,
      subject: newSubject,
      grade: newGrade,
      description: newDesc,
    });
    setCreatingClass(false);
    if (res.error || !res.data) {
      setAlert({ type: 'error', msg: res.error || 'Lỗi tạo lớp học.' });
      return;
    }
    setShowCreateClass(false);
    setNewName('');
    setNewDesc('');
    await loadClassrooms();
    setSelectedClassId(res.data.id);
    setAlert({ type: 'success', msg: isEn ? 'Classroom created.' : 'Đã tạo lớp học thành công.' });
  };

  const handleToggleLink = async (cls: ClassroomSummary) => {
    const next = !cls.inviteEnabled;
    setBusyToggleLink(true);
    const res = await ClassroomService.toggleInviteLink(cls.id, next);
    setBusyToggleLink(false);
    if (res.success) {
      setClassrooms((prev) => prev.map((c) => (c.id === cls.id ? { ...c, inviteEnabled: next } : c)));
      setAlert({
        type: 'success',
        msg: next
          ? isEn ? 'Invite link enabled.' : 'Đã bật đường link tham gia lớp.'
          : isEn ? 'Invite link disabled.' : 'Đã tắt đường link tham gia lớp.',
      });
    } else {
      setAlert({ type: 'error', msg: res.error || 'Lỗi cập nhật đường link.' });
    }
  };

  const openEditClassroom = (cls: ClassroomSummary) => {
    setEditName(cls.name);
    setEditSubject(cls.subject);
    setEditGrade(cls.grade);
    setEditDesc(cls.description || '');
    setShowEditClass(true);
  };

  const handleSaveEditClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass || !editName.trim()) return;
    setSavingEditClass(true);
    const res = await ClassroomService.updateClassroom(selectedClass.id, {
      name: editName,
      subject: editSubject,
      grade: editGrade,
      description: editDesc,
    });
    setSavingEditClass(false);
    if (!res.success) {
      setAlert({ type: 'error', msg: res.error || 'Không thể cập nhật thông tin lớp học.' });
      return;
    }
    setShowEditClass(false);
    await loadClassrooms();
    setAlert({ type: 'success', msg: isEn ? 'Classroom updated.' : 'Đã cập nhật thông tin lớp học.' });
  };

  const handleRegenerateInvite = async (cls: ClassroomSummary) => {
    if (!window.confirm(isEn ? 'Generate a new invite link? The old link will stop working.' : 'Tạo đường link mời mới? Đường link cũ sẽ không còn hiệu lực.')) {
      return;
    }
    setBusyRegenLink(true);
    const res = await ClassroomService.regenerateInviteCode(cls.id);
    setBusyRegenLink(false);
    if (res.inviteCode) {
      setClassrooms((prev) => prev.map((c) => (c.id === cls.id ? { ...c, inviteCode: res.inviteCode! } : c)));
      setAlert({ type: 'success', msg: isEn ? 'New invite link generated.' : 'Đã tạo đường link tham gia mới.' });
    } else if (res.error) {
      setAlert({ type: 'error', msg: res.error });
    }
  };

  const handleCopyInvite = async (code: string) => {
    const url = buildClassroomInviteUrl(code);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setAlert({ type: 'success', msg: url });
    }
  };

  const handleReviewMember = async (memberId: string, status: 'approved' | 'rejected') => {
    setBusyMemberId(memberId);
    const res = await ClassroomService.reviewMember(memberId, status);
    setBusyMemberId(null);
    if (res.success && selectedClass) {
      await loadClassDetail(selectedClass);
    } else if (res.error) {
      setAlert({ type: 'error', msg: res.error });
    }
  };

  const handleRemoveMember = async (memberId: string, memberName?: string) => {
    if (!window.confirm(isEn ? `Remove ${memberName || 'this student'} from classroom?` : `Xóa ${memberName || 'học sinh này'} khỏi lớp học?`)) {
      return;
    }
    setBusyMemberId(memberId);
    const res = await ClassroomService.removeMember(memberId);
    setBusyMemberId(null);
    if (res.success && selectedClass) {
      await loadClassDetail(selectedClass);
      setAlert({ type: 'success', msg: isEn ? 'Student removed.' : 'Đã xóa học sinh khỏi lớp.' });
    } else if (res.error) {
      setAlert({ type: 'error', msg: res.error });
    }
  };

  const addCustomQuestion = () => {
    setCustomQuestions((prev) => [
      ...prev,
      {
        id: `q_${Date.now()}_${prev.length}`,
        prompt: '',
        options: ['', '', '', ''],
        correctIndex: 0,
      },
    ]);
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAccount || !selectedClass) return;

    let finalTitle = assignTitle.trim();
    if (assignType === 'curriculum' && !finalTitle) {
      const foundNode = curriculumNodes.find((n) => n.id === selectedNodeId);
      finalTitle = foundNode?.title || 'Bài tập chương trình';
    }
    if (!finalTitle) return;

    const cleanQuestions =
      assignType === 'custom' || assignType === 'exam-bank'
        ? customQuestions.filter((q) => q.prompt.trim() && q.options.some((o) => o.trim()))
        : [];

    setSavingAssign(true);
    const res = await ClassroomService.createAssignment({
      classroomId: selectedClass.id,
      createdBy: currentAccount.id,
      title: finalTitle,
      instructions: assignInstructions,
      assignmentType: assignType === 'curriculum' ? 'curriculum' : 'custom',
      curriculumNodeId: assignType === 'curriculum' ? selectedNodeId : undefined,
      questions: cleanQuestions,
      dueAt: assignDueAt ? new Date(assignDueAt).toISOString() : null,
      maxPoints: assignMaxPoints,
    });
    setSavingAssign(false);

    if (!res.success) {
      setAlert({ type: 'error', msg: res.error || 'Lỗi tạo bài tập.' });
      return;
    }
    setShowCreateAssign(false);
    setAssignTitle('');
    setAssignInstructions('');
    setAssignDueAt('');
    setCustomQuestions([]);
    await loadClassDetail(selectedClass);
    setAlert({ type: 'success', msg: isEn ? 'Assignment created.' : 'Đã giao bài tập cho lớp.' });
  };

  const handleOpenCurriculumAssignment = async (assign: ClassroomAssignment) => {
    if (!assign.curriculumNodeId) return;
    // Detect subject from node id prefix
    const subj: SubjectId = assign.curriculumNodeId.startsWith('M')
      ? 'math'
      : assign.curriculumNodeId.startsWith('IC3')
        ? 'intl-informatics'
        : 'informatics';
    try {
      const cur = await loadSubjectCurriculum(subj);
      const node = cur.nodes.find((n) => n.id === assign.curriculumNodeId);
      if (node) {
        onStartCurriculumNode(node);
      } else {
        setAlert({ type: 'error', msg: 'Không tìm thấy bài học trong chương trình.' });
      }
    } catch {
      setAlert({ type: 'error', msg: 'Không tải được bài học.' });
    }
  };

  const handleMarkCurriculumDone = async (assign: ClassroomAssignment) => {
    if (!currentAccount || !selectedClass) return;
    const res = await ClassroomService.submitAssignment({
      assignmentId: assign.id,
      studentId: currentAccount.id,
      answers: { text: 'Đã hoàn thành bài học trên hệ thống.' },
    });
    if (res.success) {
      await loadClassDetail(selectedClass);
      setAlert({ type: 'success', msg: isEn ? 'Submitted!' : 'Đã xác nhận nộp bài.' });
    }
  };

  const handleSubmitCustomAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAccount || !selectedClass || !activeAssign) return;

    let autoScore: number | null = null;
    if (activeAssign.questions.length > 0) {
      let correct = 0;
      for (const q of activeAssign.questions) {
        if (selectedOpts[q.id] === q.correctIndex) correct += 1;
      }
      autoScore = Math.round(((correct / activeAssign.questions.length) * activeAssign.maxPoints) * 10) / 10;
    }

    setSubmittingWork(true);
    const res = await ClassroomService.submitAssignment({
      assignmentId: activeAssign.id,
      studentId: currentAccount.id,
      answers: {
        text: answerText.trim() || undefined,
        selectedOptions: activeAssign.questions.length > 0 ? selectedOpts : undefined,
      },
      autoScore,
    });
    setSubmittingWork(false);

    if (!res.success) {
      setAlert({ type: 'error', msg: res.error || 'Lỗi nộp bài.' });
      return;
    }
    setActiveAssign(null);
    setAnswerText('');
    setSelectedOpts({});
    await loadClassDetail(selectedClass);
    setAlert({
      type: 'success',
      msg: autoScore !== null
        ? `Đã nộp bài! Điểm trắc nghiệm: ${autoScore}/${activeAssign.maxPoints}`
        : isEn ? 'Assignment submitted!' : 'Đã nộp bài thành công!',
    });
  };

  const handleOpenGrading = async (assign: ClassroomAssignment) => {
    setGradingAssign(assign);
    setLoadingSubs(true);
    const res = await ClassroomService.listAssignmentSubmissions(assign.id);
    setLoadingSubs(false);
    if (res.error) {
      setAlert({ type: 'error', msg: res.error });
      return;
    }
    setSubmissions(res.data);
    const drafts: Record<string, { score: string; feedback: string }> = {};
    for (const s of res.data) {
      drafts[s.id] = {
        score: s.score !== null ? String(s.score) : String(assign.maxPoints),
        feedback: s.teacherFeedback || '',
      };
    }
    setGradeDrafts(drafts);
  };

  const handleSaveGrade = async (subId: string) => {
    const draft = gradeDrafts[subId];
    if (!draft) return;
    const numScore = Number(draft.score);
    if (Number.isNaN(numScore)) return;

    setBusyGradeId(subId);
    const res = await ClassroomService.gradeSubmission(subId, numScore, draft.feedback);
    setBusyGradeId(null);
    if (res.success && gradingAssign) {
      await handleOpenGrading(gradingAssign);
      setAlert({ type: 'success', msg: isEn ? 'Graded.' : 'Đã lưu điểm.' });
    } else if (res.error) {
      setAlert({ type: 'error', msg: res.error });
    }
  };

  const handleDisbandClassroom = async (cls: ClassroomSummary) => {
    const confirmed = window.confirm(
      isEn
        ? `Disband "${cls.name}"? All members and assignments in this classroom will be permanently removed.`
        : `Bạn có chắc muốn giải tán lớp "${cls.name}"? Toàn bộ thành viên và bài tập trong lớp sẽ bị xóa vĩnh viễn.`
    );
    if (!confirmed) return;

    setBusyDisband(true);
    const res = await ClassroomService.disbandClassroom(cls.id);
    setBusyDisband(false);
    if (!res.success) {
      setAlert({ type: 'error', msg: res.error || 'Không thể giải tán lớp học.' });
      return;
    }
    setSelectedClassId(null);
    await loadClassrooms();
    setAlert({ type: 'success', msg: isEn ? 'Classroom disbanded.' : 'Đã giải tán lớp học.' });
  };

  if (!currentAccount) {
    return (
      <div className="w-full max-w-[900px] mx-auto py-8 anim-fade-up">
        <div className="et-surface rounded-2xl p-8 text-center space-y-4">
          <GraduationCap size={36} className="mx-auto text-[var(--accent)]" />
          <h1 className="text-2xl font-bold">{isEn ? 'EasyStudys Classroom' : 'Lớp học EasyStudys'}</h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            {pendingInviteCode
              ? isEn
                ? 'Sign in or create an account to request joining this classroom.'
                : 'Đăng nhập hoặc tạo tài khoản để gửi yêu cầu tham gia lớp học qua đường link này.'
              : isEn
                ? 'Sign in to create classrooms, join via invite link, and complete class assignments.'
                : 'Đăng nhập để tạo lớp học, tham gia lớp qua đường link và làm bài tập được giáo viên giao.'}
          </p>
          <Button variant="primary" size="md" onClick={onOpenAuth}>
            <UserPlus size={15} />
            <span>{isEn ? 'Sign In / Sign Up' : 'Đăng nhập / Tạo tài khoản'}</span>
          </Button>
        </div>
        {/* EDIT CLASSROOM MODAL */}
        {showEditClass && (
          <ModalShell
            title={isEn ? 'Edit Classroom Info' : 'Chỉnh sửa thông tin lớp học'}
            icon={<Edit3 size={18} />}
            onClose={() => setShowEditClass(false)}
            maxWidthClass="max-w-md"
          >
            <form onSubmit={handleSaveEditClassroom} className="p-5 space-y-3">
              <Field label={isEn ? 'Classroom Name' : 'Tên lớp học'} required>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="et-input w-full p-2 text-xs"
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={isEn ? 'Subject' : 'Môn học'}>
                  <select
                    value={editSubject}
                    onChange={(e) => setEditSubject(e.target.value as SubjectId)}
                    className="et-input w-full p-2 text-xs"
                  >
                    {SUBJECT_CATALOG.map((s) => (
                      <option key={s.id} value={s.id}>{isEn ? s.nameEn : s.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label={isEn ? 'Grade' : 'Khối lớp'}>
                  <select
                    value={editGrade}
                    onChange={(e) => setEditGrade(Number(e.target.value))}
                    className="et-input w-full p-2 text-xs"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                      <option key={g} value={g}>{isEn ? `Grade ${g}` : `Lớp ${g}`}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label={isEn ? 'Description (optional)' : 'Mô tả (tùy chọn)'}>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="et-input w-full p-2 text-xs"
                />
              </Field>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowEditClass(false)}>
                  {isEn ? 'Cancel' : 'Hủy'}
                </Button>
                <Button type="submit" variant="primary" size="sm" loading={savingEditClass}>
                  {savingEditClass ? (isEn ? 'Saving...' : 'Đang lưu...') : isEn ? 'Save Changes' : 'Lưu thay đổi'}
                </Button>
              </div>
            </form>
          </ModalShell>
        )}
      </div>
    );
  }

  // Detail View inside a Classroom
  if (selectedClass) {
    const isTeacher = selectedClass.myRole === 'teacher';
    const isApproved = selectedClass.myRole === 'approved';
    const pendingMembers = members.filter((m) => m.status === 'pending');
    const approvedMembers = members.filter((m) => m.status === 'approved');

    return (
      <div className="w-full max-w-[1280px] mx-auto flex flex-col gap-5 pb-10 anim-fade-up">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Button variant="ghost" size="sm" onClick={() => setSelectedClassId(null)}>
            <ArrowLeft size={14} />
            <span>{isEn ? 'All Classrooms' : 'Danh sách lớp học'}</span>
          </Button>
          <div className="flex items-center gap-2 flex-wrap">
            {(isTeacher || isApproved) && (
              <Button variant="ghost" size="sm" onClick={() => loadClassDetail(selectedClass)} disabled={loadingDetail}>
                <RefreshCw size={14} className={loadingDetail ? 'animate-spin' : ''} />
                <span>{isEn ? 'Refresh' : 'Làm mới'}</span>
              </Button>
            )}
            {isTeacher && isTeacherAccount && (
              <>
                <Button variant="ghost" size="sm" onClick={() => openEditClassroom(selectedClass)}>
                  <Edit3 size={14} />
                  <span>{isEn ? 'Edit Class' : 'Chỉnh sửa lớp'}</span>
                </Button>
                <Button variant="danger" size="sm" loading={busyDisband} onClick={() => handleDisbandClassroom(selectedClass)}>
                  <Trash2 size={14} />
                  <span>{isEn ? 'Disband Class' : 'Giải tán lớp học'}</span>
                </Button>
              </>
            )}
          </div>
        </div>

        {alert && <AlertBanner type={alert.type} message={alert.msg} />}

        {/* Classroom Banner */}
        <section className="et-surface rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-md text-xs font-mono font-semibold bg-emerald-500/10 text-[var(--accent)]">
                {SUBJECT_CATALOG.find((s) => s.id === selectedClass.subject)?.[isEn ? 'nameEn' : 'name'] || selectedClass.subject} · {isEn ? 'Grade' : 'Lớp'} {selectedClass.grade}
              </span>
              {isTeacher && (
                <span className="px-2.5 py-0.5 rounded-md text-xs font-mono font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  {isEn ? 'Teacher' : 'Giáo viên'}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight">{selectedClass.name}</h1>
            {selectedClass.description && (
              <p className="text-xs text-[var(--text-secondary)]">{selectedClass.description}</p>
            )}
          </div>

          {isTeacher && (
            <div className="et-well rounded-xl p-3.5 space-y-2.5 shrink-0 min-w-[280px]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Link2 size={14} className="text-[var(--accent)]" />
                  <span>{isEn ? 'Classroom Invite Link' : 'Đường link tham gia lớp'}</span>
                </div>
                <button
                  type="button"
                  disabled={busyToggleLink}
                  onClick={() => handleToggleLink(selectedClass)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors disabled:opacity-50 ${
                    selectedClass.inviteEnabled
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'bg-zinc-500/15 text-[var(--text-muted)]'
                  }`}
                >
                  {busyToggleLink
                    ? '...'
                    : selectedClass.inviteEnabled
                      ? isEn ? 'Link ON' : 'Đang bật'
                      : isEn ? 'Link OFF' : 'Đang tắt'}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-[11px] font-mono px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] truncate">
                  {buildClassroomInviteUrl(selectedClass.inviteCode)}
                </code>
                <Button variant="primary" size="sm" onClick={() => handleCopyInvite(selectedClass.inviteCode)}>
                  {copiedLink ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedLink ? (isEn ? 'Copied' : 'Đã chép') : isEn ? 'Copy' : 'Sao chép'}</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  loading={busyRegenLink}
                  onClick={() => handleRegenerateInvite(selectedClass)}
                  title={isEn ? 'Generate new link' : 'Đổi đường link mới'}
                >
                  <RefreshCw size={13} />
                </Button>
              </div>
            </div>
          )}
        </section>

        {selectedClass.myRole === 'pending' && (
          <div className="et-surface rounded-2xl p-8 text-center space-y-2">
            <Clock size={30} className="mx-auto text-amber-500" />
            <h2 className="text-base font-bold">{isEn ? 'Waiting for Teacher Approval' : 'Đang chờ giáo viên phê duyệt'}</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {isEn
                ? 'You will be able to view and submit assignments once the teacher approves your request.'
                : 'Sau khi giáo viên phê duyệt, bạn sẽ vào được lớp để xem và làm bài tập.'}
            </p>
          </div>
        )}

        {selectedClass.myRole === 'rejected' && (
          <div className="et-surface rounded-2xl p-8 text-center space-y-2">
            <X size={30} className="mx-auto text-rose-500" />
            <h2 className="text-base font-bold">{isEn ? 'Request Declined' : 'Yêu cầu tham gia chưa được chấp nhận'}</h2>
          </div>
        )}

        {(isTeacher || isApproved) && (
          <>
            {/* Tabs */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-1 p-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                <button
                  type="button"
                  onClick={() => setClassTab('assignments')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                    classTab === 'assignments'
                      ? 'bg-[var(--accent)] text-white font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <FileText size={14} />
                  <span>{isEn ? `Assignments (${assignments.length})` : `Bài tập (${assignments.length})`}</span>
                </button>
                {isTeacher && (
                  <button
                    type="button"
                    onClick={() => setClassTab('progress')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                      classTab === 'progress'
                        ? 'bg-[var(--accent)] text-white font-semibold'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <BarChart3 size={14} />
                    <span>{isEn ? 'Student Progress' : 'Tiến độ học tập'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setClassTab('members')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                    classTab === 'members'
                      ? 'bg-[var(--accent)] text-white font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Users size={14} />
                  <span>
                    {isEn ? `Members (${approvedMembers.length})` : `Thành viên (${approvedMembers.length})`}
                    {isTeacher && pendingMembers.length > 0 ? ` · ${pendingMembers.length} chờ duyệt` : ''}
                  </span>
                </button>
              </div>

              {isTeacher && classTab === 'assignments' && (
                <Button variant="primary" size="sm" onClick={() => setShowCreateAssign(true)}>
                  <Plus size={14} />
                  <span>{isEn ? 'Create Assignment' : 'Giao / Tạo bài tập'}</span>
                </Button>
              )}
            </div>

            {/* ASSIGNMENTS TAB */}
            {classTab === 'assignments' && (
              <div className="space-y-3">
                {assignments.length === 0 ? (
                  <div className="et-surface rounded-2xl p-8 text-center text-xs text-[var(--text-muted)]">
                    {isTeacher
                      ? isEn ? 'No assignments yet. Click "Create Assignment" to assign work.' : 'Chưa có bài tập nào. Bấm "Giao / Tạo bài tập" để bắt đầu.'
                      : isEn ? 'No assignments posted yet.' : 'Giáo viên chưa giao bài tập nào.'}
                  </div>
                ) : (
                  assignments.map((a) => {
                    const sub = mySubmissions[a.id];
                    return (
                      <div key={a.id} className="et-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-[var(--accent)]">
                              {a.assignmentType === 'curriculum'
                                ? isEn ? 'Curriculum Lesson' : 'Bài học hệ thống'
                                : a.questions.length > 0
                                  ? `${a.questions.length} ${isEn ? 'questions' : 'câu trắc nghiệm'}`
                                  : isEn ? 'Custom Task' : 'Bài tập tự tạo'}
                            </span>
                            <span className="text-[11px] font-mono text-[var(--text-muted)]">
                              {a.maxPoints} {isEn ? 'pts' : 'điểm'}
                            </span>
                            {a.dueAt && (
                              <span className="text-[11px] text-[var(--text-muted)]">
                                · {isEn ? 'Due' : 'Hạn'}: {new Date(a.dueAt).toLocaleString()}
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold"><MathText text={a.title} /></h3>
                          {a.instructions && (
                            <p className="text-xs text-[var(--text-secondary)] whitespace-pre-line"><MathText text={a.instructions} /></p>
                          )}
                          {sub && (
                            <div className="text-xs pt-1 flex items-center gap-2 flex-wrap">
                              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                                <CheckCircle2 size={13} />
                                {sub.status === 'graded'
                                  ? `${isEn ? 'Score' : 'Điểm'}: ${sub.score}/${a.maxPoints}`
                                  : isEn ? 'Submitted' : 'Đã nộp bài'}
                              </span>
                              {sub.teacherFeedback && (
                                <span className="text-[var(--text-secondary)]">· {isEn ? 'Feedback' : 'Nhận xét'}: {sub.teacherFeedback}</span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                          {isTeacher ? (
                            <>
                              <Button variant="primary" size="sm" onClick={() => handleOpenGrading(a)}>
                                <UserCheck size={14} />
                                <span>{isEn ? 'Submissions' : 'Xem bài nộp'}</span>
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={async () => {
                                  await ClassroomService.deleteAssignment(a.id);
                                  await loadClassDetail(selectedClass);
                                }}
                              >
                                <Trash2 size={14} className="text-rose-500" />
                              </Button>
                            </>
                          ) : a.assignmentType === 'curriculum' ? (
                            <>
                              <Button variant="primary" size="sm" onClick={() => handleOpenCurriculumAssignment(a)}>
                                <BookOpen size={14} />
                                <span>{isEn ? 'Open Lesson' : 'Làm bài ngay'}</span>
                              </Button>
                              {!sub && (
                                <Button variant="ghost" size="sm" onClick={() => handleMarkCurriculumDone(a)}>
                                  <Check size={14} />
                                  <span>{isEn ? 'Mark Done' : 'Xác nhận đã làm'}</span>
                                </Button>
                              )}
                            </>
                          ) : (
                            <Button
                              variant={sub ? 'ghost' : 'primary'}
                              size="sm"
                              onClick={() => {
                                setActiveAssign(a);
                                setAnswerText(sub?.answers.text || '');
                                setSelectedOpts(sub?.answers.selectedOptions || {});
                              }}
                            >
                              <Send size={14} />
                              <span>{sub ? (isEn ? 'View / Resubmit' : 'Xem / Nộp lại') : isEn ? 'Do Assignment' : 'Làm & Nộp bài'}</span>
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* PROGRESS TAB (TEACHER) */}
            {classTab === 'progress' && isTeacher && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    {
                      label: isEn ? 'Approved Students' : 'Học sinh trong lớp',
                      value: approvedMembers.length,
                      Icon: Users,
                      cls: 'text-emerald-500',
                    },
                    {
                      label: isEn ? 'Avg XP' : 'XP trung bình',
                      value:
                        approvedMembers.length > 0
                          ? Math.round(approvedMembers.reduce((acc, m) => acc + m.xp, 0) / approvedMembers.length)
                          : 0,
                      Icon: Award,
                      cls: 'text-amber-500',
                    },
                    {
                      label: isEn ? 'Avg Lessons Done' : 'Bài học xong (TB)',
                      value:
                        approvedMembers.length > 0
                          ? Math.round(
                              (approvedMembers.reduce((acc, m) => acc + m.completedLessons, 0) / approvedMembers.length) * 10
                            ) / 10
                          : 0,
                      Icon: BookOpen,
                      cls: 'text-sky-500',
                    },
                    {
                      label: isEn ? 'Class Submissions' : 'Tổng lượt nộp bài',
                      value: approvedMembers.reduce((acc, m) => acc + m.submittedCount, 0),
                      Icon: CheckCircle2,
                      cls: 'text-indigo-500',
                    },
                  ].map((kpi) => (
                    <div key={kpi.label} className="et-surface rounded-xl p-4 space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span>{kpi.label}</span>
                        <kpi.Icon size={15} className={kpi.cls} />
                      </div>
                      <div className="text-2xl font-bold font-mono tabular-nums">{kpi.value}</div>
                    </div>
                  ))}
                </div>

                <div className="et-surface rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                          <th className="py-2.5 px-3 font-semibold">{isEn ? 'Student' : 'Học sinh'}</th>
                          <th className="py-2.5 px-3 font-semibold">{isEn ? 'XP & Streak' : 'XP & Chuỗi ngày'}</th>
                          <th className="py-2.5 px-3 font-semibold">{isEn ? 'Lessons & Stars' : 'Bài học & Sao'}</th>
                          <th className="py-2.5 px-3 font-semibold">{isEn ? 'Class Work' : 'Bài tập lớp'}</th>
                          <th className="py-2.5 px-3 font-semibold">{isEn ? 'Avg Score' : 'Điểm TB'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {approvedMembers.map((m) => {
                          const online = isUserOnlineNow(m.userId, m.isOnline, m.lastSeenAt, liveOnlineIds);
                          return (
                            <tr key={m.id} className="border-b border-[var(--border-subtle)] last:border-b-0">
                              <td className="py-2.5 px-3">
                                <div className="flex items-center gap-2.5">
                                  <div className="relative shrink-0">
                                    <UserAvatar name={m.fullName} size={28} />
                                    <span
                                      className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[var(--bg-surface)] ${
                                        online ? 'bg-emerald-500' : 'bg-zinc-400'
                                      }`}
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-semibold truncate">{m.fullName}</div>
                                    <div className="text-[11px] font-mono text-[var(--text-muted)]">
                                      @{m.username || 'user'} · {isEn ? 'G' : 'L'}{m.grade}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-2.5 px-3 font-mono tabular-nums">
                                <div className="font-semibold text-amber-500">{m.xp} XP</div>
                                <div className="text-[11px] text-[var(--text-muted)] inline-flex items-center gap-1">
                                  <Flame size={11} className="text-orange-500" /> {m.streakDays} {isEn ? 'days' : 'ngày'}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 font-mono tabular-nums">
                                <div className="font-semibold text-[var(--text-primary)]">{m.completedLessons} {isEn ? 'lessons' : 'bài'}</div>
                                <div className="text-[11px] text-[var(--text-muted)] inline-flex items-center gap-1">
                                  <Star size={11} className="text-amber-500" /> {m.totalStars} {isEn ? 'stars' : 'sao'}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 font-mono tabular-nums">
                                <span>
                                  {m.submittedCount}/{assignments.length} {isEn ? 'submitted' : 'đã nộp'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-mono tabular-nums font-semibold">
                                {m.avgScore !== null ? (
                                  <span className="text-emerald-600 dark:text-emerald-400">{m.avgScore}</span>
                                ) : (
                                  <span className="text-[var(--text-muted)]">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                        {approvedMembers.length === 0 && (
                          <tr>
                            <td colSpan={5} className="py-8 text-center text-[var(--text-muted)]">
                              {isEn ? 'No approved students in this classroom yet.' : 'Chưa có học sinh nào trong lớp.'}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* MEMBERS TAB */}
            {classTab === 'members' && (
              <div className="space-y-5">
                {isTeacher && pendingMembers.length > 0 && (
                  <div className="et-surface rounded-2xl p-5 space-y-3 border-amber-500/40">
                    <h3 className="text-sm font-bold text-amber-600 dark:text-amber-400">
                      {isEn ? `Pending Approval (${pendingMembers.length})` : `Chờ phê duyệt vào lớp (${pendingMembers.length})`}
                    </h3>
                    <div className="space-y-2">
                      {pendingMembers.map((m) => (
                        <div key={m.id} className="et-well rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-3 min-w-0">
                            <UserAvatar name={m.fullName} size={30} />
                            <div className="min-w-0">
                              <div className="font-semibold truncate">{m.fullName}</div>
                              <div className="text-[11px] font-mono text-[var(--text-muted)]">
                                @{m.username || 'user'} · {isEn ? 'Grade' : 'Lớp'} {m.grade}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Button variant="primary" size="sm" loading={busyMemberId === m.id} onClick={() => handleReviewMember(m.id, 'approved')}>
                              <Check size={13} /> {isEn ? 'Approve' : 'Phê duyệt'}
                            </Button>
                            <Button variant="danger" size="sm" loading={busyMemberId === m.id} onClick={() => handleReviewMember(m.id, 'rejected')}>
                              <X size={13} /> {isEn ? 'Decline' : 'Từ chối'}
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="et-surface rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold">
                    {isEn ? `Students (${approvedMembers.length})` : `Học sinh trong lớp (${approvedMembers.length})`}
                  </h3>
                  {approvedMembers.length === 0 ? (
                    <div className="text-xs text-[var(--text-muted)] py-4 text-center">
                      {isEn ? 'No approved students yet.' : 'Chưa có học sinh nào được duyệt vào lớp.'}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {approvedMembers.map((m) => {
                        const online = isUserOnlineNow(m.userId, m.isOnline, m.lastSeenAt, liveOnlineIds);
                        const presenceText = formatPresenceStatus(online, m.lastSeenAt, isEn);
                        return (
                          <div key={m.id} className="et-well rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="relative shrink-0">
                                <UserAvatar name={m.fullName} size={30} />
                                <span
                                  className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[var(--bg-surface)] ${
                                    online ? 'bg-emerald-500' : 'bg-zinc-400'
                                  }`}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold truncate">{m.fullName}</div>
                                <div className="text-[11px] text-[var(--text-muted)] truncate">
                                  @{m.username || 'user'} · <span className={online ? 'text-emerald-600 dark:text-emerald-400' : ''}>{presenceText}</span>
                                </div>
                              </div>
                            </div>
                            {isTeacher && (
                              <Button
                                variant="ghost"
                                size="sm"
                                loading={busyMemberId === m.id}
                                onClick={() => handleRemoveMember(m.id, m.fullName)}
                                title={isEn ? 'Remove from class' : 'Xóa khỏi lớp'}
                              >
                                <Trash2 size={13} className="text-rose-500" />
                              </Button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* CREATE ASSIGNMENT MODAL */}
        {showCreateAssign && (
          <ModalShell
            title={isEn ? 'Create Assignment' : 'Giao / Tạo bài tập mới'}
            icon={<FileText size={18} />}
            onClose={() => setShowCreateAssign(false)}
            maxWidthClass="max-w-2xl"
          >
            <form onSubmit={handleCreateAssignment} className="p-5 overflow-y-auto flex-1 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setAssignType('custom')}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                    assignType === 'custom' ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'et-well'
                  }`}
                >
                  {isEn ? 'Create from Scratch' : 'Tạo mới hoàn toàn'}
                </button>
                <button
                  type="button"
                  onClick={() => setAssignType('exam-bank')}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                    assignType === 'exam-bank' ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'et-well'
                  }`}
                >
                  {isEn ? 'Build Exam from Question Bank' : 'Tạo đề từ câu hỏi có sẵn'}
                </button>
                <button
                  type="button"
                  onClick={() => setAssignType('curriculum')}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                    assignType === 'curriculum' ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'et-well'
                  }`}
                >
                  {isEn ? 'Assign Curriculum Lesson' : 'Giao bài học hệ thống'}
                </button>
              </div>

              {(assignType === 'curriculum' || assignType === 'exam-bank') && (() => {
                const filteredNodes =
                  bankGradeFilter === 'all'
                    ? curriculumNodes
                    : curriculumNodes.filter((n) => n.grade === bankGradeFilter);
                const pickedNode = curriculumNodes.find((n) => n.id === selectedNodeId) || filteredNodes[0];
                const nodeQuiz = pickedNode?.lesson_data?.quiz || [];
                return (
                  <div className="et-well rounded-xl p-3.5 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <Field label={isEn ? 'Subject' : 'Môn học'}>
                        <select
                          value={curriculumSubject}
                          onChange={(e) => {
                            setCurriculumSubject(e.target.value as SubjectId);
                            setBankGradeFilter('all');
                          }}
                          className="et-input w-full p-2 text-xs"
                        >
                          {SUBJECT_CATALOG.map((s) => (
                            <option key={s.id} value={s.id}>{isEn ? s.nameEn : s.name}</option>
                          ))}
                        </select>
                      </Field>
                      <Field label={isEn ? 'Grade' : 'Lọc khối lớp'}>
                        <select
                          value={bankGradeFilter}
                          onChange={(e) => setBankGradeFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                          className="et-input w-full p-2 text-xs"
                        >
                          <option value="all">{isEn ? 'All Grades' : 'Tất cả khối'}</option>
                          {Array.from(new Set(curriculumNodes.map((n) => n.grade)))
                            .sort((a, b) => a - b)
                            .map((g) => (
                              <option key={g} value={g}>{isEn ? `Grade ${g}` : `Lớp ${g}`}</option>
                            ))}
                        </select>
                      </Field>
                      <Field label={isEn ? 'Lesson' : 'Chọn bài học'}>
                        <select
                          value={pickedNode?.id || ''}
                          onChange={(e) => setSelectedNodeId(e.target.value)}
                          className="et-input w-full p-2 text-xs"
                        >
                          {filteredNodes.map((n) => (
                            <option key={n.id} value={n.id}>
                              {isEn ? 'G' : 'L'}{n.grade} · {n.title}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>

                    {assignType === 'exam-bank' && pickedNode && (
                      <div className="space-y-2 border-t border-[var(--border-subtle)] pt-2.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs font-semibold">
                            {isEn ? `Questions in "${pickedNode.title}" (${nodeQuiz.length})` : `Câu hỏi có sẵn trong "${pickedNode.title}" (${nodeQuiz.length})`}
                          </span>
                          {nodeQuiz.length > 0 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                const toAdd: CustomQuestion[] = nodeQuiz.map((q, idx) => ({
                                  id: `bank_${pickedNode.id}_${idx}_${Date.now()}`,
                                  prompt: q.question,
                                  options: q.options,
                                  correctIndex: q.answer,
                                }));
                                setCustomQuestions((prev) => {
                                  const existingPrompts = new Set(prev.map((x) => x.prompt));
                                  return [...prev, ...toAdd.filter((x) => !existingPrompts.has(x.prompt))];
                                });
                              }}
                            >
                              <Plus size={13} /> {isEn ? 'Add All Questions' : 'Thêm tất cả câu này'}
                            </Button>
                          )}
                        </div>
                        {nodeQuiz.length === 0 ? (
                          <div className="text-xs text-[var(--text-muted)]">
                            {isEn ? 'This lesson has no quiz questions.' : 'Bài học này chưa có câu hỏi trắc nghiệm.'}
                          </div>
                        ) : (
                          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                            {nodeQuiz.map((q, idx) => {
                              const alreadyAdded = customQuestions.some((cq) => cq.prompt === q.question);
                              return (
                                <div
                                  key={idx}
                                  className="p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs"
                                >
                                  <span className="line-clamp-2 flex-1"><MathText text={q.question} /></span>
                                  <Button
                                    type="button"
                                    variant={alreadyAdded ? 'ghost' : 'primary'}
                                    size="sm"
                                    onClick={() => {
                                      if (alreadyAdded) {
                                        setCustomQuestions((prev) => prev.filter((cq) => cq.prompt !== q.question));
                                      } else {
                                        setCustomQuestions((prev) => [
                                          ...prev,
                                          {
                                            id: `bank_${pickedNode.id}_${idx}_${Date.now()}`,
                                            prompt: q.question,
                                            options: q.options,
                                            correctIndex: q.answer,
                                          },
                                        ]);
                                      }
                                    }}
                                  >
                                    {alreadyAdded ? (isEn ? 'Added' : 'Đã chọn') : isEn ? 'Add' : '+ Thêm'}
                                  </Button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              <Field label={isEn ? 'Assignment Title' : 'Tiêu đề bài tập / Đề kiểm tra'} required={assignType !== 'curriculum'}>
                <input
                  type="text"
                  required={assignType !== 'curriculum'}
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  placeholder={assignType === 'curriculum' ? (isEn ? 'Optional (defaults to lesson title)' : 'Để trống sẽ lấy tên bài học') : 'Ví dụ: Kiểm tra 15 phút / Bài tập tuần 5'}
                  className="et-input w-full p-2 text-xs"
                />
              </Field>

              <Field label={isEn ? 'Instructions' : 'Hướng dẫn / Đề bài'}>
                <textarea
                  rows={3}
                  value={assignInstructions}
                  onChange={(e) => setAssignInstructions(e.target.value)}
                  placeholder={isEn ? 'Write instructions for students...' : 'Nhập yêu cầu hoặc hướng dẫn cho học sinh...'}
                  className="et-input w-full p-2 text-xs"
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label={isEn ? 'Due Date (optional)' : 'Hạn nộp (tùy chọn)'}>
                  <input
                    type="datetime-local"
                    value={assignDueAt}
                    onChange={(e) => setAssignDueAt(e.target.value)}
                    className="et-input w-full p-2 text-xs"
                  />
                </Field>
                <Field label={isEn ? 'Max Points' : 'Thang điểm'}>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={assignMaxPoints}
                    onChange={(e) => setAssignMaxPoints(Number(e.target.value) || 10)}
                    className="et-input w-full p-2 text-xs"
                  />
                </Field>
              </div>

              {(assignType === 'custom' || assignType === 'exam-bank') && (
                <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">
                      {isEn
                        ? `Exam / Quiz Questions (${customQuestions.length})`
                        : `Danh sách câu hỏi (${customQuestions.length} câu · tự động chấm điểm)`}
                    </span>
                    <Button type="button" variant="ghost" size="sm" onClick={addCustomQuestion}>
                      <Plus size={13} /> {isEn ? 'Add Question' : 'Thêm câu hỏi'}
                    </Button>
                  </div>

                  {customQuestions.map((q, qIdx) => (
                    <div key={q.id} className="et-well rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold">Câu {qIdx + 1}</span>
                        <button
                          type="button"
                          onClick={() => setCustomQuestions((prev) => prev.filter((item) => item.id !== q.id))}
                          className="text-rose-500 text-xs cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={q.prompt}
                        onChange={(e) =>
                          setCustomQuestions((prev) =>
                            prev.map((item) => (item.id === q.id ? { ...item, prompt: e.target.value } : item))
                          )
                        }
                        placeholder="Nhập nội dung câu hỏi..."
                        className="et-input w-full p-2 text-xs"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oIdx) => (
                          <div key={oIdx} className="flex items-center gap-1.5">
                            <input
                              type="radio"
                              name={`correct-${q.id}`}
                              checked={q.correctIndex === oIdx}
                              onChange={() =>
                                setCustomQuestions((prev) =>
                                  prev.map((item) => (item.id === q.id ? { ...item, correctIndex: oIdx } : item))
                                )
                              }
                              title="Đáp án đúng"
                            />
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) =>
                                setCustomQuestions((prev) =>
                                  prev.map((item) => {
                                    if (item.id !== q.id) return item;
                                    const nextOpts = [...item.options];
                                    nextOpts[oIdx] = e.target.value;
                                    return { ...item, options: nextOpts };
                                  })
                                )
                              }
                              placeholder={`Đáp án ${String.fromCharCode(65 + oIdx)}`}
                              className="et-input flex-1 p-1.5 text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowCreateAssign(false)}>
                  {isEn ? 'Cancel' : 'Hủy'}
                </Button>
                <Button type="submit" variant="primary" size="sm" loading={savingAssign}>
                  {savingAssign ? (isEn ? 'Saving...' : 'Đang lưu...') : isEn ? 'Post Assignment' : 'Giao bài tập'}
                </Button>
              </div>
            </form>
          </ModalShell>
        )}

        {/* STUDENT DO CUSTOM ASSIGNMENT MODAL */}
        {activeAssign && (
          <ModalShell
            title={<MathText text={activeAssign.title} />}
            icon={<Send size={18} />}
            onClose={() => setActiveAssign(null)}
            maxWidthClass="max-w-2xl"
          >
            <form onSubmit={handleSubmitCustomAssignment} className="p-5 overflow-y-auto flex-1 space-y-4">
              {activeAssign.instructions && (
                <div className="et-well rounded-xl p-3 text-xs text-[var(--text-secondary)] whitespace-pre-line">
                  <MathText text={activeAssign.instructions} />
                </div>
              )}

              {activeAssign.questions.map((q, idx) => (
                <div key={q.id} className="et-well rounded-xl p-3.5 space-y-2">
                  <div className="text-xs font-bold">
                    {idx + 1}. <MathText text={q.prompt} />
                  </div>
                  <div className="space-y-1.5">
                    {q.options.map((opt, oIdx) => (
                      <label
                        key={oIdx}
                        className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer ${
                          selectedOpts[q.id] === oIdx ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`ans-${q.id}`}
                          checked={selectedOpts[q.id] === oIdx}
                          onChange={() => setSelectedOpts((prev) => ({ ...prev, [q.id]: oIdx }))}
                        />
                        <span><MathText text={opt} /></span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}

              <Field label={isEn ? 'Written Answer / Notes' : 'Bài làm / Ghi chú gửi giáo viên'}>
                <textarea
                  rows={4}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder={isEn ? 'Write your answer here...' : 'Nhập câu trả lời của em tại đây...'}
                  className="et-input w-full p-2.5 text-xs"
                />
              </Field>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setActiveAssign(null)}>
                  {isEn ? 'Cancel' : 'Đóng'}
                </Button>
                <Button type="submit" variant="primary" size="sm" loading={submittingWork}>
                  {submittingWork ? (isEn ? 'Submitting...' : 'Đang nộp...') : isEn ? 'Submit' : 'Nộp bài'}
                </Button>
              </div>
            </form>
          </ModalShell>
        )}

        {/* TEACHER GRADING SUBMISSIONS MODAL */}
        {gradingAssign && (
          <ModalShell
            title={`${isEn ? 'Submissions' : 'Bài nộp'} · ${gradingAssign.title}`}
            icon={<UserCheck size={18} />}
            onClose={() => setGradingAssign(null)}
            maxWidthClass="max-w-3xl"
          >
            <div className="p-5 overflow-y-auto flex-1 space-y-3">
              {loadingSubs ? (
                <div className="text-center text-xs text-[var(--text-muted)] py-6">Đang tải bài nộp...</div>
              ) : submissions.length === 0 ? (
                <div className="text-center text-xs text-[var(--text-muted)] py-6">Chưa có học sinh nào nộp bài.</div>
              ) : (
                submissions.map((s) => {
                  const draft = gradeDrafts[s.id] || { score: '', feedback: '' };
                  return (
                    <div key={s.id} className="et-well rounded-xl p-4 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <UserAvatar name={s.fullName} size={26} />
                          <div>
                            <span className="font-bold">{s.fullName}</span>{' '}
                            <span className="font-mono text-[11px] text-[var(--text-muted)]">@{s.username || 'user'}</span>
                          </div>
                        </div>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {new Date(s.submittedAt).toLocaleString()}
                        </span>
                      </div>

                      {s.answers.text && (
                        <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] whitespace-pre-line">
                          {s.answers.text}
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                        <input
                          type="number"
                          step="0.1"
                          value={draft.score}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [s.id]: { ...draft, score: e.target.value },
                            }))
                          }
                          placeholder={`Điểm / ${gradingAssign.maxPoints}`}
                          className="et-input w-28 p-1.5 text-xs font-mono"
                        />
                        <input
                          type="text"
                          value={draft.feedback}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [s.id]: { ...draft, feedback: e.target.value },
                            }))
                          }
                          placeholder="Nhận xét cho học sinh..."
                          className="et-input flex-1 p-1.5 text-xs"
                        />
                        <Button variant="primary" size="sm" loading={busyGradeId === s.id} onClick={() => handleSaveGrade(s.id)}>
                          {isEn ? 'Save Grade' : 'Lưu điểm'}
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </ModalShell>
        )}
        {/* EDIT CLASSROOM MODAL */}
        {showEditClass && (
          <ModalShell
            title={isEn ? 'Edit Classroom Info' : 'Chỉnh sửa thông tin lớp học'}
            icon={<Edit3 size={18} />}
            onClose={() => setShowEditClass(false)}
            maxWidthClass="max-w-md"
          >
            <form onSubmit={handleSaveEditClassroom} className="p-5 space-y-3">
              <Field label={isEn ? 'Classroom Name' : 'Tên lớp học'} required>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="et-input w-full p-2 text-xs"
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={isEn ? 'Subject' : 'Môn học'}>
                  <select
                    value={editSubject}
                    onChange={(e) => setEditSubject(e.target.value as SubjectId)}
                    className="et-input w-full p-2 text-xs"
                  >
                    {SUBJECT_CATALOG.map((s) => (
                      <option key={s.id} value={s.id}>{isEn ? s.nameEn : s.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label={isEn ? 'Grade' : 'Khối lớp'}>
                  <select
                    value={editGrade}
                    onChange={(e) => setEditGrade(Number(e.target.value))}
                    className="et-input w-full p-2 text-xs"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                      <option key={g} value={g}>{isEn ? `Grade ${g}` : `Lớp ${g}`}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label={isEn ? 'Description (optional)' : 'Mô tả (tùy chọn)'}>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="et-input w-full p-2 text-xs"
                />
              </Field>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowEditClass(false)}>
                  {isEn ? 'Cancel' : 'Hủy'}
                </Button>
                <Button type="submit" variant="primary" size="sm" loading={savingEditClass}>
                  {savingEditClass ? (isEn ? 'Saving...' : 'Đang lưu...') : isEn ? 'Save Changes' : 'Lưu thay đổi'}
                </Button>
              </div>
            </form>
          </ModalShell>
        )}
      </div>
    );
  }

  // Lobby View (List of Classrooms + Join by Link + Create Class)
  const teachingClasses = classrooms.filter((c) => c.myRole === 'teacher');
  const joinedClasses = classrooms.filter((c) => c.myRole !== 'teacher');

  return (
    <div className="w-full max-w-[1280px] mx-auto flex flex-col gap-6 pb-10 anim-fade-up">
      <section className="et-surface rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <GraduationCap size={24} className="text-[var(--accent)]" />
            <span>{isEn ? 'Classrooms' : 'Lớp học'}</span>
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            {isEn
              ? 'Join a classroom via invite link (requires teacher approval) or create your own class to assign exercises.'
              : 'Tham gia lớp học bằng đường link (cần giáo viên phê duyệt) hoặc tạo lớp để giao và chấm bài tập.'}
          </p>
        </div>
        {isTeacherAccount && (
          <Button variant="primary" size="md" onClick={() => setShowCreateClass(true)}>
            <Plus size={15} />
            <span>{isEn ? 'Create Classroom' : 'Tạo lớp học'}</span>
          </Button>
        )}
      </section>

      {alert && <AlertBanner type={alert.type} message={alert.msg} />}

      {/* Join via Link / Code */}
      <section className="et-surface rounded-2xl p-5 space-y-3">
        <div className="text-sm font-bold flex items-center gap-2">
          <Link2 size={16} className="text-[var(--accent)]" />
          <span>{isEn ? 'Join Classroom via Link or Code' : 'Tham gia lớp học bằng đường link hoặc mã lớp'}</span>
        </div>
        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={joinInput}
            onChange={(e) => setJoinInput(e.target.value)}
            placeholder={isEn ? 'Paste classroom link (?class=...) or invite code' : 'Dán đường link lớp học (?class=...) hoặc mã lớp...'}
            className="et-input flex-1 px-3 py-2 text-xs font-mono"
          />
          <Button type="submit" variant="primary" size="sm" loading={lookingUp}>
            {lookingUp ? (isEn ? 'Checking...' : 'Đang kiểm tra...') : isEn ? 'Find Classroom' : 'Tìm lớp học'}
          </Button>
        </form>

        {lookupResult?.found && (
          <div className="et-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="font-bold text-sm">{lookupResult.name}</div>
              <div className="text-xs text-[var(--text-secondary)]">
                {isEn ? 'Teacher' : 'Giáo viên'}: <strong>{lookupResult.teacherName}</strong> · {isEn ? 'Grade' : 'Lớp'} {lookupResult.grade}
              </div>
              {!lookupResult.inviteEnabled && lookupResult.myStatus === 'none' && (
                <div className="text-xs text-rose-500 font-medium">
                  {isEn ? 'Invite link is currently disabled by the teacher.' : 'Đường link lớp học hiện đang được giáo viên tắt.'}
                </div>
              )}
            </div>
            <div>
              {lookupResult.myStatus === 'teacher' || lookupResult.myStatus === 'approved' ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    if (lookupResult.id) setSelectedClassId(lookupResult.id);
                    onClearPendingInvite();
                  }}
                >
                  {isEn ? 'Open Classroom' : 'Vào lớp học'}
                </Button>
              ) : lookupResult.myStatus === 'pending' ? (
                <span className="px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 text-xs font-semibold">
                  {isEn ? 'Pending Approval' : 'Đang chờ giáo viên duyệt'}
                </span>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!lookupResult.inviteEnabled}
                  loading={joining}
                  onClick={handleRequestJoin}
                >
                  <UserPlus size={14} />
                  <span>{joining ? (isEn ? 'Sending...' : 'Đang gửi...') : isEn ? 'Request to Join' : 'Xin vào lớp học'}</span>
                </Button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Classroom Lists */}
      {loading ? (
        <PageLoader label={isEn ? 'Loading classrooms...' : 'Đang tải danh sách lớp học...'} />
      ) : (
        <div className="space-y-6">
          {teachingClasses.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {isEn ? 'Classes You Teach' : 'Lớp bạn giảng dạy'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {teachingClasses.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => setSelectedClassId(c.id)}
                    className="et-surface rounded-2xl p-5 et-card-hover cursor-pointer space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold">
                        {isEn ? 'Teacher' : 'Giáo viên'}
                      </span>
                      <span className={`text-[11px] font-mono ${c.inviteEnabled ? 'text-emerald-500' : 'text-[var(--text-muted)]'}`}>
                        {c.inviteEnabled ? 'Link ON' : 'Link OFF'}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-bold text-base">{c.name}</h3>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">
                        {SUBJECT_CATALOG.find((s) => s.id === c.subject)?.[isEn ? 'nameEn' : 'name']} · {isEn ? 'Grade' : 'Lớp'} {c.grade}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {isEn ? 'Joined Classrooms' : 'Lớp học của bạn'}
            </h2>
            {joinedClasses.length === 0 ? (
              <div className="et-surface rounded-2xl p-8 text-center text-xs text-[var(--text-muted)]">
                {isEn ? 'You have not joined any classroom yet.' : 'Bạn chưa tham gia lớp học nào.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {joinedClasses.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => setSelectedClassId(c.id)}
                    className="et-surface rounded-2xl p-5 et-card-hover cursor-pointer space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                          c.myRole === 'approved'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : c.myRole === 'pending'
                              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                              : 'bg-rose-500/15 text-rose-500'
                        }`}
                      >
                        {c.myRole === 'approved'
                          ? isEn ? 'Approved' : 'Đã tham gia'
                          : c.myRole === 'pending'
                            ? isEn ? 'Pending' : 'Chờ duyệt'
                            : isEn ? 'Declined' : 'Từ chối'}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-bold text-base">{c.name}</h3>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">
                        {SUBJECT_CATALOG.find((s) => s.id === c.subject)?.[isEn ? 'nameEn' : 'name']} · {isEn ? 'Grade' : 'Lớp'} {c.grade}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* CREATE CLASSROOM MODAL */}
      {showCreateClass && (
        <ModalShell
          title={isEn ? 'Create New Classroom' : 'Tạo lớp học mới'}
          icon={<GraduationCap size={18} />}
          onClose={() => setShowCreateClass(false)}
          maxWidthClass="max-w-md"
        >
          <form onSubmit={handleCreateClassroom} className="p-5 space-y-3">
            <Field label={isEn ? 'Classroom Name' : 'Tên lớp học'} required>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ví dụ: Tin học 7A1"
                className="et-input w-full p-2 text-xs"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={isEn ? 'Subject' : 'Môn học'}>
                <select
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value as SubjectId)}
                  className="et-input w-full p-2 text-xs"
                >
                  {SUBJECT_CATALOG.map((s) => (
                    <option key={s.id} value={s.id}>{isEn ? s.nameEn : s.name}</option>
                  ))}
                </select>
              </Field>
              <Field label={isEn ? 'Grade' : 'Khối lớp'}>
                <select
                  value={newGrade}
                  onChange={(e) => setNewGrade(Number(e.target.value))}
                  className="et-input w-full p-2 text-xs"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                    <option key={g} value={g}>{isEn ? `Grade ${g}` : `Lớp ${g}`}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label={isEn ? 'Description (optional)' : 'Mô tả (tùy chọn)'}>
              <textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Ghi chú thêm về lớp học..."
                className="et-input w-full p-2 text-xs"
              />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowCreateClass(false)}>
                {isEn ? 'Cancel' : 'Hủy'}
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={creatingClass}>
                {creatingClass ? (isEn ? 'Creating...' : 'Đang tạo...') : isEn ? 'Create' : 'Tạo lớp'}
              </Button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};

export default ClassroomView;
